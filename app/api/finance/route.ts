import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

export async function GET(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    // Fetch incomes and expenses
    const expenses = await prisma.expense.findMany({
      where: { farmId },
      orderBy: { date: 'desc' },
    })

    const incomes = await prisma.income.findMany({
      where: { farmId },
      orderBy: { date: 'desc' },
    })

    // Health-related expenses (vaccinations, medications, etc.)
    const healthExpenses = expenses.filter(e => e.category === 'HEALTH')
    const totalHealthExpenses = healthExpenses.reduce((sum, e) => sum + e.amount, 0)

    // Cost per flock and cost per egg calculations
    // 1. Total eggs produced on this farm
    const eggCountAggregation = await prisma.eggProduction.aggregate({
      where: { flock: { farmId } },
      _sum: { totalEggs: true },
    })
    const totalEggs = eggCountAggregation._sum.totalEggs ?? 0

    // 2. Total expenses
    const totalExpensesSum = expenses.reduce((sum, e) => sum + e.amount, 0)
    const costPerEgg = totalEggs > 0 ? (totalExpensesSum / totalEggs) : 0

    return NextResponse.json({
      expenses,
      incomes,
      healthExpenses,
      totalHealthExpenses,
      metrics: {
        totalEggs,
        costPerEgg,
      },
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to load financial records' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    const body = await request.json()
    const { action, date, category, description, amount } = body

    if (!category || !description || amount === undefined || !date) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const amt = parseFloat(amount)
    if (amt <= 0) return NextResponse.json({ error: 'Amount must be greater than 0' }, { status: 400 })

    if (action === 'expense') {
      const record = await prisma.expense.create({
        data: {
          farmId,
          date: new Date(date),
          category,
          description,
          amount: amt,
        },
      })
      return NextResponse.json(record, { status: 201 })
    }

    if (action === 'income') {
      const record = await prisma.income.create({
        data: {
          farmId,
          date: new Date(date),
          category,
          description,
          amount: amt,
        },
      })
      return NextResponse.json(record, { status: 201 })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to record transaction' }, { status: 500 })
  }
}
