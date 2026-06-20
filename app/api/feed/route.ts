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

    const feedTypes = await prisma.feedType.findMany({
      orderBy: { name: 'asc' },
    })

    const logsWhere: any = {
      flock: {
        farmId,
        deletedAt: null,
      },
    }
    if (flockId) {
      logsWhere.flockId = flockId
    }

    const feedLogs = await prisma.feedLog.findMany({
      where: logsWhere,
      orderBy: { date: 'desc' },
      include: {
        flock: { select: { name: true, currentQuantity: true } },
        feedType: { select: { name: true, unit: true } },
      },
    })

    return NextResponse.json({ feedTypes, feedLogs })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to load feed data' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    const body = await request.json()
    const { action } = body

    // 1. Create a FeedType
    if (action === 'create_feed_type') {
      const { name, unit, costPerUnit, supplier } = body
      if (!name) return NextResponse.json({ error: 'Name is required' }, { status: 400 })

      const newType = await prisma.feedType.create({
        data: {
          name,
          unit: unit || 'kg',
          costPerUnit: parseFloat(costPerUnit || 0),
          supplier: supplier || null,
        },
      })

      // Also create an inventory item for this feed type so it can be tracked
      await prisma.inventoryItem.create({
        data: {
          farmId,
          name: `${name} Inventory`,
          category: 'FEED',
          feedTypeId: newType.id,
          quantity: 0,
          unit: unit || 'kg',
          minStock: 50,
        },
      })

      return NextResponse.json(newType, { status: 201 })
    }

    // 2. Restock feed inventory
    if (action === 'restock_feed') {
      const { feedTypeId, quantity, date, totalCost, note } = body
      if (!feedTypeId || quantity === undefined) {
        return NextResponse.json({ error: 'Feed type and quantity are required' }, { status: 400 })
      }

      const qty = parseFloat(quantity)
      const feedType = await prisma.feedType.findUnique({ where: { id: feedTypeId } })
      if (!feedType) return NextResponse.json({ error: 'Feed type not found' }, { status: 404 })

      const cost = parseFloat(totalCost || 0) || qty * feedType.costPerUnit

      const restockResult = await prisma.$transaction(async (tx) => {
        const inventoryItem = await tx.inventoryItem.findFirst({
          where: { farmId, category: 'FEED', feedTypeId },
        })

        if (inventoryItem) {
          await tx.inventoryItem.update({
            where: { id: inventoryItem.id },
            data: { quantity: { increment: qty } },
          })
          await tx.inventoryTransaction.create({
            data: {
              itemId: inventoryItem.id,
              type: 'IN',
              quantity: qty,
              date: date ? new Date(date) : new Date(),
              note: note || `Restock: ${qty} ${feedType.unit} of ${feedType.name}`,
            },
          })
        } else {
          const newItem = await tx.inventoryItem.create({
            data: {
              farmId,
              name: `${feedType.name} Inventory`,
              category: 'FEED',
              feedTypeId,
              quantity: qty,
              unit: feedType.unit,
              minStock: 50,
            },
          })
          await tx.inventoryTransaction.create({
            data: {
              itemId: newItem.id,
              type: 'IN',
              quantity: qty,
              date: date ? new Date(date) : new Date(),
              note: note || `Initial stock: ${qty} ${feedType.unit} of ${feedType.name}`,
            },
          })
        }

        // Log expense for the feed purchase
        if (cost > 0) {
          await tx.expense.create({
            data: {
              farmId,
              date: date ? new Date(date) : new Date(),
              category: 'FEED',
              description: `Feed purchase: ${qty} ${feedType.unit} of ${feedType.name}`,
              amount: cost,
            },
          })
        }

        return { feedTypeId, qty, cost }
      })

      return NextResponse.json(restockResult, { status: 201 })
    }

    // 3. Log Feed Consumption (default)
    const { flockId, flockIds, feedTypeId, date, quantity, totalCost } = body
    const targetFlockIds = flockIds && flockIds.length > 0 ? flockIds : (flockId ? [flockId] : [])

    if (targetFlockIds.length === 0 || !feedTypeId || !date || quantity === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const qty = parseFloat(quantity)
    const cost = parseFloat(totalCost || 0)

    // Check flocks
    const flocks = await prisma.flock.findMany({
      where: { id: { in: targetFlockIds }, farmId, deletedAt: null },
    })
    if (flocks.length === 0) return NextResponse.json({ error: 'Flocks not found' }, { status: 404 })

    // Check feed type
    const feedType = await prisma.feedType.findUnique({
      where: { id: feedTypeId },
    })
    if (!feedType) return NextResponse.json({ error: 'Feed type not found' }, { status: 404 })

    let totalBirds = 0
    for (const flock of flocks) {
      totalBirds += flock.currentQuantity
    }

    if (totalBirds === 0) {
      return NextResponse.json({ error: 'Selected flocks have 0 birds.' }, { status: 400 })
    }

    // Write log and update inventory in transaction
    const log = await prisma.$transaction(async (tx) => {
      let remainingQty = qty
      let remainingCost = cost
      const createdLogs = []

      for (let i = 0; i < flocks.length; i++) {
        const flock = flocks[i]
        let flockQty = 0
        let flockCost = 0

        if (i === flocks.length - 1) {
          flockQty = remainingQty
          flockCost = remainingCost
        } else {
          const ratio = flock.currentQuantity / totalBirds
          flockQty = parseFloat((qty * ratio).toFixed(2))
          flockCost = parseFloat((cost * ratio).toFixed(2))

          remainingQty -= flockQty
          remainingCost -= flockCost
        }

        const feedLog = await tx.feedLog.create({
          data: {
            flockId: flock.id,
            feedTypeId,
            date: new Date(date),
            quantity: flockQty,
            totalCost: flockCost,
          },
        })
        createdLogs.push(feedLog)

        // Record financial expense
        await tx.expense.create({
          data: {
            farmId,
            date: new Date(date),
            category: 'FEED',
            description: `Feed consumed by flock ${flock.name} (${flockQty} ${feedType.unit})`,
            amount: flockCost,
          },
        })
      }

      // Find matching inventory item for this feed type
      const inventoryItem = await tx.inventoryItem.findFirst({
        where: { farmId, category: 'FEED', feedTypeId },
      })

      if (inventoryItem) {
        await tx.inventoryItem.update({
          where: { id: inventoryItem.id },
          data: {
            quantity: { decrement: qty },
          },
        })

        const note = flocks.length === 1
          ? `Feed consumption for flock: ${flocks[0].name}`
          : `Feed consumption for multiple flocks (${flocks.length})`

        await tx.inventoryTransaction.create({
          data: {
            itemId: inventoryItem.id,
            type: 'OUT',
            quantity: qty,
            date: new Date(date),
            note,
          },
        })
      }

      return createdLogs[0] // Return first log to satisfy schema or return full array if expected, but first log is safe
    })

    return NextResponse.json(log, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to record feed log' }, { status: 500 })
  }
}
