import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

export async function GET() {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm' }, { status: 400 })

    const flocks = await prisma.flock.findMany({
      where: { farmId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { eggProductions: true, mortalityLogs: true } } },
    })

    return NextResponse.json(flocks)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to load flocks' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm' }, { status: 400 })

    const body = await request.json()
    const { name, breed, arrivalDate, quantity, status, notes, purchaseCost, ageAtArrivalDays, layingAgeRequirementDays } = body

    if (!name || !breed || !arrivalDate || !quantity) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const flock = await prisma.$transaction(async (tx) => {
      const cost = parseFloat(purchaseCost || 0)
      const newFlock = await tx.flock.create({
        data: {
          farmId, name, breed,
          arrivalDate: new Date(arrivalDate),
          quantity: parseInt(quantity),
          currentQuantity: parseInt(quantity),
          purchasePrice: cost,
          status: status || 'GROWING',
          ageAtArrivalDays: ageAtArrivalDays ? parseInt(ageAtArrivalDays) : 0,
          layingAgeRequirementDays: layingAgeRequirementDays ? parseInt(layingAgeRequirementDays) : 126,
          notes: notes || null,
        },
      })

      // Log purchase expense if cost provided
      if (cost > 0) {
        await tx.expense.create({
          data: {
            farmId,
            date: new Date(arrivalDate),
            category: 'BIRDS',
            description: `Flock purchase: ${name} (${quantity} birds - ${breed})`,
            amount: cost,
          },
        })
      }

      return newFlock
    })

    return NextResponse.json(flock, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to create flock' }, { status: 500 })
  }
}
