import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    const body = await request.json()
    const { status, paidAmount } = body

    if (!status) {
      return NextResponse.json({ error: 'Status is required' }, { status: 400 })
    }

    // Verify ownership
    const existing = await prisma.saleOrder.findFirst({
      where: { id, farmId },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Sale order not found' }, { status: 404 })
    }

    const newPaidAmount =
      status === 'PAID'
        ? paidAmount !== undefined
          ? parseFloat(paidAmount)
          : existing.totalAmount
        : existing.paidAmount

    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.saleOrder.update({
        where: { id },
        data: {
          status,
          paidAmount: newPaidAmount,
        },
        include: {
          saleItems: true,
        },
      })

      // If marking as PAID and there is a new payment delta, record income
      const previousPaid = existing.paidAmount
      const paymentDelta = newPaidAmount - previousPaid

      if (status === 'PAID' && paymentDelta > 0) {
        await tx.income.create({
          data: {
            farmId,
            date: existing.date,
            category: existing.type === 'EGGS' ? 'EGG_SALES' : 'BIRD_SALES',
            description: `Payment received for Order #${id} (${existing.customerName})`,
            amount: paymentDelta,
          },
        })
      }

      return order
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to update sale order' }, { status: 500 })
  }
}
