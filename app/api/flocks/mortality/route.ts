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

    const logs = await prisma.mortalityLog.findMany({
      where: {
        flock: {
          farmId,
          ...(flockId ? { id: flockId } : {}),
          deletedAt: null,
        },
      },
      orderBy: { date: 'desc' },
      include: {
        flock: {
          select: { name: true, breed: true },
        },
      },
    })

    return NextResponse.json(logs)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to fetch mortality logs' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    const body = await request.json()
    const { flockId, date, count, reason, cost } = body

    if (!flockId || !date || count === undefined || count === null) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const deadCount = parseInt(count)
    if (isNaN(deadCount) || deadCount <= 0) {
      return NextResponse.json({ error: 'Invalid count' }, { status: 400 })
    }

    // Verify flock belongs to farm
    const flock = await prisma.flock.findFirst({
      where: { id: flockId, farmId, deletedAt: null },
    })
    if (!flock) return NextResponse.json({ error: 'Flock not found' }, { status: 404 })

    if (flock.currentQuantity < deadCount) {
      return NextResponse.json({ error: 'Mortality count cannot exceed current flock size' }, { status: 400 })
    }

    const log = await prisma.$transaction(async (tx) => {
      // 1. Create mortality log
      const mortality = await tx.mortalityLog.create({
        data: {
          flockId,
          date: new Date(date),
          count: deadCount,
          reason: reason || null,
        },
      })

      // 2. Record mortality expense if cost provided
      const mortalityCost = parseFloat(cost || 0)
      if (mortalityCost > 0) {
        await tx.expense.create({
          data: {
            farmId,
            date: new Date(date),
            category: 'HEALTH',
            description: `Mortality: ${deadCount} birds for flock ${flock.name}`,
            amount: mortalityCost,
          },
        })
      }

      // 3. Decrement flock current quantity
      await tx.flock.update({
        where: { id: flockId },
        data: {
          currentQuantity: {
            decrement: deadCount,
          },
        },
      })

      return mortality
    })

    return NextResponse.json(log, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to log mortality' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 })

    const log = await prisma.mortalityLog.findUnique({
      where: { id },
      include: { flock: true },
    })

    if (!log || log.flock.farmId !== farmId) {
      return NextResponse.json({ error: 'Log not found' }, { status: 404 })
    }

    await prisma.$transaction(async (tx) => {
      // 1. Revert the flock quantity incrementing it back
      await tx.flock.update({
        where: { id: log.flockId },
        data: {
          currentQuantity: {
            increment: log.count,
          },
        },
      })

      // 2. Delete the associated health expense if it exists
      await tx.expense.deleteMany({
        where: {
          farmId,
          date: log.date,
          category: 'HEALTH',
          description: {
            startsWith: `Mortality: ${log.count} birds for flock `,
          },
        },
      })

      // 3. Delete mortality log
      await tx.mortalityLog.delete({
        where: { id },
      })
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to delete mortality log' }, { status: 500 })
  }
}
