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

    const whereFlock: any = { farmId, deletedAt: null }
    if (flockId) {
      whereFlock.id = flockId
    }

    // Get all records for matching flocks
    const vaccinations = await prisma.vaccinationRecord.findMany({
      where: { flock: whereFlock },
      orderBy: { date: 'desc' },
      include: { flock: { select: { name: true } } },
    })

    const medications = await prisma.medicationLog.findMany({
      where: { flock: whereFlock },
      orderBy: { date: 'desc' },
      include: { flock: { select: { name: true } } },
    })

    const diseases = await prisma.diseaseReport.findMany({
      where: { flock: whereFlock },
      orderBy: { date: 'desc' },
      include: { flock: { select: { name: true } } },
    })

    return NextResponse.json({ vaccinations, medications, diseases })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to load health records' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    const body = await request.json()
    const { action, flockId } = body

    if (!flockId) {
      return NextResponse.json({ error: 'Flock ID is required' }, { status: 400 })
    }

    // Verify flock belongs to farm
    const flock = await prisma.flock.findFirst({
      where: { id: flockId, farmId, deletedAt: null },
    })
    if (!flock) return NextResponse.json({ error: 'Flock not found' }, { status: 404 })

    if (action === 'vaccination') {
      const { date, vaccineName, dose, withdrawalDays, notes } = body
      if (!vaccineName || !date) {
        return NextResponse.json({ error: 'Vaccine name and date are required' }, { status: 400 })
      }

      const record = await prisma.$transaction(async (tx) => {
        const vaccination = await tx.vaccinationRecord.create({
          data: {
            flockId,
            date: new Date(date),
            vaccineName,
            dose: dose || null,
            withdrawalDays: parseInt(withdrawalDays || 0),
            notes: notes || null,
          },
        })

        // Try to deduct from MEDICINE inventory matching the vaccine name
        const vaccineStock = await tx.inventoryItem.findFirst({
          where: {
            farmId,
            category: 'MEDICINE',
            name: { contains: vaccineName },
          },
        })

        const qtyUsed = parseFloat(body.quantity || 0)
        if (vaccineStock && qtyUsed > 0) {
          await tx.inventoryItem.update({
            where: { id: vaccineStock.id },
            data: { quantity: { decrement: qtyUsed } },
          })
          await tx.inventoryTransaction.create({
            data: {
              itemId: vaccineStock.id,
              type: 'OUT',
              quantity: qtyUsed,
              date: new Date(date),
              note: `Vaccination applied to flock: ${flock.name} (${vaccineName})`,
            },
          })
        }

        // Record health expense if cost provided
        const cost = parseFloat(body.cost || 0)
        if (cost > 0) {
          await tx.expense.create({
            data: {
              farmId,
              date: new Date(date),
              category: 'HEALTH',
              description: `Vaccination: ${vaccineName} for flock ${flock.name}`,
              amount: cost,
            },
          })
        }

        return vaccination
      })

      return NextResponse.json(record, { status: 201 })
    }

    if (action === 'medication') {
      const { date, medicine, dose, withdrawalDays, notes, quantity } = body
      if (!medicine || !date) {
        return NextResponse.json({ error: 'Medicine and date are required' }, { status: 400 })
      }
      const qtyUsed = parseFloat(quantity || 1)

      const record = await prisma.$transaction(async (tx) => {
        const medLog = await tx.medicationLog.create({
          data: {
            flockId,
            date: new Date(date),
            medicine,
            dose: dose || null,
            withdrawalDays: parseInt(withdrawalDays || 0),
            notes: notes || null,
          },
        })

        // Auto-deduct from MEDICINE inventory (fuzzy match by name)
        const medStock = await tx.inventoryItem.findFirst({
          where: {
            farmId,
            category: 'MEDICINE',
            name: { contains: medicine },
          },
        })

        if (medStock && qtyUsed > 0) {
          await tx.inventoryItem.update({
            where: { id: medStock.id },
            data: { quantity: { decrement: qtyUsed } },
          })
          await tx.inventoryTransaction.create({
            data: {
              itemId: medStock.id,
              type: 'OUT',
              quantity: qtyUsed,
              date: new Date(date),
              note: `Medication administered to flock: ${flock.name} (${medicine})`,
            },
          })
        }

        // Record health expense if cost provided
        const cost = parseFloat(body.cost || 0)
        if (cost > 0) {
          await tx.expense.create({
            data: {
              farmId,
              date: new Date(date),
              category: 'HEALTH',
              description: `Medication: ${medicine} for flock ${flock.name}`,
              amount: cost,
            },
          })
        }

        return medLog
      })

      return NextResponse.json(record, { status: 201 })
    }

    if (action === 'disease') {
      const { date, disease, affectedCount, resolved, notes, cost } = body
      if (!disease || !date || affectedCount === undefined) {
        return NextResponse.json({ error: 'Disease name, date, and affected count required' }, { status: 400 })
      }
      const record = await prisma.diseaseReport.create({
        data: {
          flockId,
          date: new Date(date),
          disease,
          affectedCount: parseInt(affectedCount || 0),
          resolved: !!resolved,
          notes: notes || null,
        },
      })

      // Record disease treatment expense if cost provided
      const diseaseCost = parseFloat(cost || 0)
      if (diseaseCost > 0) {
        await prisma.expense.create({
          data: {
            farmId,
            date: new Date(date),
            category: 'HEALTH',
            description: `Disease treatment: ${disease} for flock ${flock.name}`,
            amount: diseaseCost,
          },
        })
      }

      return NextResponse.json(record, { status: 201 })
    }

    if (action === 'resolve_disease') {
      const { id, resolved } = body
      if (!id) return NextResponse.json({ error: 'Record ID required' }, { status: 400 })

      const record = await prisma.diseaseReport.update({
        where: { id },
        data: { resolved: !!resolved },
      })
      return NextResponse.json(record)
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to save health record' }, { status: 500 })
  }
}
