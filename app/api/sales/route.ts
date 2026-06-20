import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

export async function GET(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    const sales = await prisma.saleOrder.findMany({
      where: { farmId },
      orderBy: { date: 'desc' },
      include: {
        saleItems: true,
      },
    })

    return NextResponse.json(sales)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to load sales' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    const body = await request.json()
    const { type, date, customerName, status, paidAmount, notes, saleItems, flockId } = body

    if (!type || !date || !saleItems || saleItems.length === 0) {
      return NextResponse.json({ error: 'Type, date, and sale items are required' }, { status: 400 })
    }

    // Calculate total amount
    let totalAmount = 0
    const itemsData = saleItems.map((item: any) => {
      const quantity = parseFloat(item.quantity)
      const unitPrice = parseFloat(item.unitPrice)
      const amount = quantity * unitPrice
      totalAmount += amount
      return {
        description: item.description,
        quantity,
        unitPrice,
        amount,
      }
    })

    const pAmount = parseFloat(paidAmount || 0)

    // Execute in a transaction to handle auto-deduction of inventory or flock bird count, and update finance!
    const order = await prisma.$transaction(async (tx) => {
      // 1. Create Sale Order
      const saleOrder = await tx.saleOrder.create({
        data: {
          farmId,
          type,
          date: new Date(date),
          customerName: customerName || 'Walk-in Customer',
          status: status || 'PENDING',
          totalAmount,
          paidAmount: pAmount,
          notes: notes || null,
          saleItems: {
            create: itemsData,
          },
        },
        include: {
          saleItems: true,
        },
      })

      // 2. Inventory / Flock deduction logic
      if (type === 'EGGS') {
        // Sum total eggs sold (quantity is in trays, convert to individual eggs by multiplying by 30)
        const totalEggsSold = itemsData.reduce((sum: number, item: any) => sum + (item.quantity * 30), 0)
        
        // Find egg stock inventory item
        const eggStock = await tx.inventoryItem.findFirst({
          where: { farmId, category: 'EGGS' },
        })

        if (!eggStock || eggStock.quantity < totalEggsSold) {
          const availableTrays = eggStock ? parseFloat((eggStock.quantity / 30).toFixed(2)) : 0
          const requestedTrays = parseFloat((totalEggsSold / 30).toFixed(2))
          throw new Error(`Insufficient egg stock. Available: ${availableTrays} trays (${eggStock?.quantity ?? 0} eggs). Requested: ${requestedTrays} trays (${totalEggsSold} eggs).`)
        }

        await tx.inventoryItem.update({
          where: { id: eggStock.id },
          data: {
            quantity: { decrement: totalEggsSold },
          },
        })

        await tx.inventoryTransaction.create({
          data: {
            itemId: eggStock.id,
            type: 'OUT',
            quantity: totalEggsSold,
            date: new Date(date),
            note: `Sale Order #${saleOrder.id} - ${customerName}`,
          },
        })
      } else if (type === 'BIRDS' && flockId) {
        // Live bird sale - deduct from flock
        const totalBirdsSold = itemsData.reduce((sum: number, item: any) => sum + item.quantity, 0)

        const flock = await tx.flock.findFirst({
          where: { id: flockId, farmId, deletedAt: null },
        })

        if (!flock || flock.currentQuantity < totalBirdsSold) {
          throw new Error(`Insufficient birds in flock ${flock?.name ?? ''}. Available: ${flock?.currentQuantity ?? 0}, requested: ${totalBirdsSold}.`)
        }

        const newQty = Math.max(0, flock.currentQuantity - totalBirdsSold)
        await tx.flock.update({
          where: { id: flock.id },
          data: {
            currentQuantity: newQty,
            status: newQty === 0 ? 'SOLD' : flock.status,
          },
        })
      }

      // 3. Finance Income Sync
      if (pAmount > 0) {
        await tx.income.create({
          data: {
            farmId,
            date: new Date(date),
            category: type === 'EGGS' ? 'EGG_SALES' : 'BIRD_SALES',
            description: `Payment for Sale Order #${saleOrder.id} (${customerName})`,
            amount: pAmount,
          },
        })
      }

      return saleOrder
    })

    return NextResponse.json(order, { status: 201 })
  } catch (error: any) {
    console.error(error)
    return NextResponse.json({ error: error.message || 'Failed to record sale order' }, { status: 400 })
  }
}
