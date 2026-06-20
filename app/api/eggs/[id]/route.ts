import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    const body = await request.json()
    const { flockId, date, totalEggs, damagedEggs } = body

    if (!date || totalEggs === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Verify the egg production record belongs to this farm
    const existing = await prisma.eggProduction.findFirst({
      where: {
        id,
        flock: {
          farmId,
          deletedAt: null,
        },
      },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 })
    }

    const tEggs = parseInt(totalEggs)
    const dEggs = parseInt(damagedEggs || 0)
    const trays = parseFloat(((tEggs - dEggs) / 30).toFixed(2))

    const updated = await prisma.eggProduction.update({
      where: { id },
      data: {
        ...(flockId ? { flockId } : {}),
        date: new Date(date),
        totalEggs: tEggs,
        damagedEggs: dEggs,
        trays,
      },
      include: {
        flock: {
          select: {
            name: true,
            currentQuantity: true,
          },
        },
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to update egg production log' }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    // Verify the egg production record belongs to this farm
    const existing = await prisma.eggProduction.findFirst({
      where: {
        id,
        flock: {
          farmId,
          deletedAt: null,
        },
      },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 })
    }

    await prisma.eggProduction.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to delete egg production log' }, { status: 500 })
  }
}
