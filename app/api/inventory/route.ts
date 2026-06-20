import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

export async function GET(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')

    const where: any = { farmId }
    if (category) {
      where.category = category
    }

    const items = await prisma.inventoryItem.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        transactions: {
          orderBy: { date: 'desc' },
          take: 10,
        },
      },
    })

    return NextResponse.json(items)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to load inventory' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    const body = await request.json()
    const { action } = body

    // 1. Create a new inventory item manually
    if (action === 'create_item') {
      const { name, category, quantity, unit, minStock, expiryDate } = body
      if (!name || !category) {
        return NextResponse.json({ error: 'Name and category are required' }, { status: 400 })
      }

      const item = await prisma.inventoryItem.create({
        data: {
          farmId,
          name,
          category,
          quantity: parseFloat(quantity || 0),
          unit: unit || 'units',
          minStock: parseFloat(minStock || 0),
          expiryDate: expiryDate ? new Date(expiryDate) : null,
        },
      })

      if (parseFloat(quantity || 0) > 0) {
        await prisma.inventoryTransaction.create({
          data: {
            itemId: item.id,
            type: 'IN',
            quantity: parseFloat(quantity),
            date: new Date(),
            note: 'Initial stock intake',
          },
        })
      }

      return NextResponse.json(item, { status: 201 })
    }

    // 2. Log a manual Stock transaction (IN / OUT)
    const { itemId, type, quantity, note, date } = body
    if (!itemId || !type || quantity === undefined) {
      return NextResponse.json({ error: 'Missing required transaction fields' }, { status: 400 })
    }

    const qty = parseFloat(quantity)
    if (qty <= 0) return NextResponse.json({ error: 'Quantity must be greater than 0' }, { status: 400 })

    const item = await prisma.inventoryItem.findFirst({
      where: { id: itemId, farmId },
    })
    if (!item) return NextResponse.json({ error: 'Inventory item not found' }, { status: 404 })

    const updatedItem = await prisma.$transaction(async (tx) => {
      const updated = await tx.inventoryItem.update({
        where: { id: itemId },
        data: {
          quantity: type === 'IN' ? { increment: qty } : { decrement: qty },
        },
      })

      await tx.inventoryTransaction.create({
        data: {
          itemId,
          type,
          quantity: qty,
          date: date ? new Date(date) : new Date(),
          note: note || `Manual stock adjustment (${type})`,
        },
      })

      return updated
    })

    return NextResponse.json(updatedItem)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to adjust stock' }, { status: 500 })
  }
}
