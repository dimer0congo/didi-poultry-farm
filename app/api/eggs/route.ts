import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

export async function GET(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    const { searchParams } = new URL(request.url)
    const flockId = searchParams.get('flockId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    const where: any = {
      flock: {
        farmId,
        deletedAt: null,
      },
    }

    if (flockId) {
      where.flockId = flockId
    }

    if (startDate || endDate) {
      where.date = {}
      if (startDate) where.date.gte = new Date(startDate)
      if (endDate) {
        const end = new Date(endDate)
        end.setHours(23, 59, 59, 999)
        where.date.lte = end
      }
    }

    const logs = await prisma.eggProduction.findMany({
      where,
      orderBy: { date: 'desc' },
      include: {
        flock: {
          select: {
            name: true,
            currentQuantity: true,
          },
        },
      },
    })

    return NextResponse.json(logs)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to load production logs' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    const body = await request.json()
    // Support both legacy single flockId and new flockIds array
    const { flockId, flockIds, date, totalEggs, damagedEggs } = body
    
    const targetFlockIds = flockIds && flockIds.length > 0 ? flockIds : (flockId ? [flockId] : [])

    if (targetFlockIds.length === 0 || !date || totalEggs === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const tEggs = parseInt(totalEggs)
    const dEggs = parseInt(damagedEggs || 0)

    // 1. Verify flocks exist
    const flocks = await prisma.flock.findMany({
      where: { id: { in: targetFlockIds }, farmId, deletedAt: null },
    })

    if (flocks.length === 0) {
      return NextResponse.json({ error: 'Flocks not found' }, { status: 404 })
    }

    const prodDate = new Date(date)
    let totalBirds = 0

    // Validate ages and calculate total birds for proportional split
    for (const flock of flocks) {
      const arrivalDate = new Date(flock.arrivalDate)
      const daysSinceArrival = Math.floor((prodDate.getTime() - arrivalDate.getTime()) / (1000 * 60 * 60 * 24))
      const currentAgeDays = (flock.ageAtArrivalDays || 0) + daysSinceArrival

      if (flock.status !== 'LAYING' && currentAgeDays < (flock.layingAgeRequirementDays || 126)) {
        return NextResponse.json({ error: `Flock ${flock.name} has not reached laying age (${currentAgeDays}/${flock.layingAgeRequirementDays || 126} days) and is not manually marked as LAYING.` }, { status: 400 })
      }
      
      totalBirds += flock.currentQuantity
    }

    if (totalBirds === 0) {
       return NextResponse.json({ error: 'Selected flocks have 0 birds.' }, { status: 400 })
    }

    // 2. Create production logs in transaction to auto-update egg stock inventory
    const result = await prisma.$transaction(async (tx) => {
      let remainingTEggs = tEggs
      let remainingDEggs = dEggs
      const createdLogs = []
      
      for (let i = 0; i < flocks.length; i++) {
        const flock = flocks[i]

        // Auto-update to LAYING if it reached the age but still GROWING
        const arrivalDate = new Date(flock.arrivalDate)
        const daysSinceArrival = Math.floor((prodDate.getTime() - arrivalDate.getTime()) / (1000 * 60 * 60 * 24))
        const currentAgeDays = (flock.ageAtArrivalDays || 0) + daysSinceArrival
        if (flock.status === 'GROWING' && currentAgeDays >= (flock.layingAgeRequirementDays || 126)) {
          await tx.flock.update({
            where: { id: flock.id },
            data: { status: 'LAYING' }
          })
        }

        // Proportional split
        let flockTEggs = 0;
        let flockDEggs = 0;
        
        if (i === flocks.length - 1) {
          // Last flock gets the remainder
          flockTEggs = remainingTEggs
          flockDEggs = remainingDEggs
        } else {
          const ratio = flock.currentQuantity / totalBirds
          flockTEggs = Math.round(tEggs * ratio)
          flockDEggs = Math.round(dEggs * ratio)
          
          remainingTEggs -= flockTEggs
          remainingDEggs -= flockDEggs
        }

        const trays = parseFloat((flockTEggs / 30).toFixed(2))

        const log = await tx.eggProduction.create({
          data: {
            flockId: flock.id,
            date: new Date(date),
            totalEggs: flockTEggs,
            damagedEggs: flockDEggs,
            trays,
          },
        })
        createdLogs.push(log)
      }

      // Update/Create Egg Inventory Item ONCE for the total
      const netEggs = tEggs - dEggs
      if (netEggs > 0) {
        const inventoryItem = await tx.inventoryItem.findFirst({
          where: { farmId, category: 'EGGS' },
        })

        const note = flocks.length === 1 
          ? `Egg production from flock: ${flocks[0].name}`
          : `Egg production from multiple flocks (${flocks.length})`

        if (inventoryItem) {
          await tx.inventoryItem.update({
            where: { id: inventoryItem.id },
            data: {
              quantity: { increment: netEggs },
            },
          })

          await tx.inventoryTransaction.create({
            data: {
              itemId: inventoryItem.id,
              type: 'IN',
              quantity: netEggs,
              date: new Date(date),
              note,
            },
          })
        } else {
          const newItem = await tx.inventoryItem.create({
            data: {
              farmId,
              name: 'Egg Stock',
              category: 'EGGS',
              quantity: netEggs,
              unit: 'eggs',
              minStock: 100,
            },
          })

          await tx.inventoryTransaction.create({
            data: {
              itemId: newItem.id,
              type: 'IN',
              quantity: netEggs,
              date: new Date(date),
              note,
            },
          })
        }
      }

      return createdLogs
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to record egg production' }, { status: 500 })
  }
}
