import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const flock = await prisma.flock.findUnique({
      where: { id },
      include: {
        mortalityLogs: { orderBy: { date: 'desc' }, take: 20 },
        eggProductions: { orderBy: { date: 'desc' }, take: 30 },
        feedLogs: { orderBy: { date: 'desc' }, take: 20, include: { feedType: true } },
        vaccinations: { orderBy: { date: 'desc' } },
        medicationLogs: { orderBy: { date: 'desc' } },
        diseaseReports: { orderBy: { date: 'desc' } },
      },
    })
    if (!flock) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(flock)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to load flock' }, { status: 500 })
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const flock = await prisma.flock.update({
      where: { id },
      data: {
        ...(body.name && { name: body.name }),
        ...(body.breed && { breed: body.breed }),
        ...(body.arrivalDate && { arrivalDate: new Date(body.arrivalDate) }),
        ...(body.quantity !== undefined && { quantity: parseInt(body.quantity) }),
        ...(body.currentQuantity !== undefined && { currentQuantity: parseInt(body.currentQuantity) }),
        ...(body.purchasePrice !== undefined && { purchasePrice: parseFloat(body.purchasePrice) }),
        ...(body.status && { status: body.status }),
        ...(body.ageAtArrivalDays !== undefined && { ageAtArrivalDays: parseInt(body.ageAtArrivalDays) }),
        ...(body.layingAgeRequirementDays !== undefined && { layingAgeRequirementDays: parseInt(body.layingAgeRequirementDays) }),
        ...(body.notes !== undefined && { notes: body.notes }),
      },
    })
    return NextResponse.json(flock)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to update flock' }, { status: 500 })
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await prisma.flock.update({ where: { id }, data: { deletedAt: new Date() } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to delete flock' }, { status: 500 })
  }
}
