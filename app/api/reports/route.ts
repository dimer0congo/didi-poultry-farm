import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

export async function GET(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    const { searchParams } = new URL(request.url)
    const now = new Date()
    const month = parseInt(searchParams.get('month') ?? String(now.getMonth() + 1))
    const year = parseInt(searchParams.get('year') ?? String(now.getFullYear()))

    const startDate = new Date(year, month - 1, 1)
    const endDate = new Date(year, month, 0, 23, 59, 59, 999)
    const daysInMonth = endDate.getDate()

    // 1. Flock Performance (overall, not monthly)
    const flocks = await prisma.flock.findMany({
      where: { farmId, deletedAt: null },
      include: {
        mortalityLogs: true,
      },
    })

    const flockPerformance = flocks.map((f) => {
      const totalDeaths = f.mortalityLogs.reduce((sum, m) => sum + m.count, 0)
      const survivalRate = f.quantity > 0 ? (((f.quantity - totalDeaths) / f.quantity) * 100).toFixed(1) : '100'
      return {
        id: f.id,
        name: f.name,
        breed: f.breed,
        initialQty: f.quantity,
        currentQty: f.currentQuantity,
        deaths: totalDeaths,
        survivalRate: parseFloat(survivalRate),
        status: f.status,
      }
    })

    // 2. Monthly Expense Breakdown
    const expenseGroups = await prisma.expense.groupBy({
      by: ['category'],
      where: { farmId, date: { gte: startDate, lte: endDate } },
      _sum: { amount: true },
    })

    const costBreakdown = expenseGroups.map((g) => ({
      category: g.category,
      amount: g._sum.amount ?? 0,
    }))

    const totalExpenses = expenseGroups.reduce((sum, g) => sum + (g._sum.amount ?? 0), 0)

    // 3. Monthly Egg Production (daily)
    const eggProductions = await prisma.eggProduction.findMany({
      where: {
        flock: { farmId, deletedAt: null },
        date: { gte: startDate, lte: endDate },
      },
      orderBy: { date: 'asc' },
    })

    const dailyEggMap = new Map<string, { totalEggs: number; damagedEggs: number; trays: number }>()
    for (const r of eggProductions) {
      const key = r.date.toISOString().split('T')[0]
      const e = dailyEggMap.get(key) ?? { totalEggs: 0, damagedEggs: 0, trays: 0 }
      e.totalEggs += r.totalEggs
      e.damagedEggs += r.damagedEggs
      e.trays += r.trays
      dailyEggMap.set(key, e)
    }

    const dailyEggProduction = Array.from(dailyEggMap.entries()).map(([date, d]) => ({
      date,
      ...d,
    }))

    const totalEggs = eggProductions.reduce((s, r) => s + r.totalEggs, 0)

    // 4. Monthly Income
    const incomes = await prisma.income.findMany({
      where: { farmId, date: { gte: startDate, lte: endDate } },
    })

    const totalIncome = incomes.reduce((s, i) => s + i.amount, 0)

    const incomeGroups = await prisma.income.groupBy({
      by: ['category'],
      where: { farmId, date: { gte: startDate, lte: endDate } },
      _sum: { amount: true },
    })

    // 5. Previous Month data for comparison
    const prevStart = new Date(year, month - 2, 1)
    const prevEnd = new Date(year, month - 1, 0, 23, 59, 59, 999)

    const [prevExpenses, prevEggs, prevIncomes] = await Promise.all([
      prisma.expense.aggregate({
        where: { farmId, date: { gte: prevStart, lte: prevEnd } },
        _sum: { amount: true },
      }),
      prisma.eggProduction.aggregate({
        where: { flock: { farmId, deletedAt: null }, date: { gte: prevStart, lte: prevEnd } },
        _sum: { totalEggs: true },
      }),
      prisma.income.aggregate({
        where: { farmId, date: { gte: prevStart, lte: prevEnd } },
        _sum: { amount: true },
      }),
    ])

    // 6. Forecast (based on last 7 days)
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const recentEggs = await prisma.eggProduction.findMany({
      where: {
        flock: { farmId, deletedAt: null },
        date: { gte: sevenDaysAgo },
      },
    })

    const totalRecentEggs = recentEggs.reduce((s, r) => s + r.totalEggs, 0)
    const avgDailyEggs = recentEggs.length > 0 ? Math.round(totalRecentEggs / 7) : 0

    const forecast = Array.from({ length: 4 }).map((_, i) => ({
      week: `Week ${i + 1}`,
      forecastEggs: avgDailyEggs * 7,
      forecastTrays: Math.round((avgDailyEggs * 7) / 30),
    }))

    // 7. Advanced Intelligence Integrations
    // Fetch Feed Logs for the selected month to compute accurate Feed Conversion & Feed Efficiency
    const feedLogs = await prisma.feedLog.findMany({
      where: {
        flock: { farmId, deletedAt: null },
        date: { gte: startDate, lte: endDate },
      },
      include: { feedType: true }
    })
    const totalFeedQty = feedLogs.reduce((sum, l) => sum + l.quantity, 0)
    const totalFeedCost = feedLogs.reduce((sum, l) => sum + l.totalCost, 0)

    // Calculate Feed Cost per egg (from logs or expenses)
    const feedExpenseAmt = costBreakdown.find(c => c.category === 'FEED')?.amount ?? 0
    const aggregateFeedCost = Math.max(totalFeedCost, feedExpenseAmt)
    const feedCostPerEgg = totalEggs > 0 ? aggregateFeedCost / totalEggs : 0

    // Feed Conversion Ratio (FCR): kg of feed per dozen eggs
    const fcr = (totalEggs > 0 && totalFeedQty > 0) ? (totalFeedQty / (totalEggs / 12)) : 0

    // Laying Rate calculation: (totalEggs / totalHenDays) * 100
    // Total Hen Days = Sum for all active laying flocks of: (flock.currentQuantity * daysInMonth)
    const layingFlocks = flocks.filter(f => f.status === 'LAYING' && f.deletedAt === null)
    const totalLayingCapacity = layingFlocks.reduce((sum, f) => sum + f.currentQuantity, 0)
    const totalHenDays = totalLayingCapacity * daysInMonth
    const layingRate = totalHenDays > 0 ? (totalEggs / totalHenDays) * 100 : 0

    // Health and immunization highlights for the selected month
    const diseaseReports = await prisma.diseaseReport.findMany({
      where: {
        flock: { farmId, deletedAt: null },
        date: { gte: startDate, lte: endDate },
      },
      include: { flock: true },
      orderBy: { date: 'desc' },
    })

    const vaccinations = await prisma.vaccinationRecord.findMany({
      where: {
        flock: { farmId, deletedAt: null },
        date: { gte: startDate, lte: endDate },
      },
      include: { flock: true },
      orderBy: { date: 'desc' },
    })

    const monthlyHealthReports = diseaseReports.map((d) => ({
      id: d.id,
      date: d.date.toISOString(),
      disease: d.disease,
      affectedCount: d.affectedCount,
      resolved: d.resolved,
      flockName: d.flock.name,
      notes: d.notes,
    }))

    const monthlyVaccinations = vaccinations.map((v) => ({
      id: v.id,
      date: v.date.toISOString(),
      vaccineName: v.vaccineName,
      dose: v.dose,
      flockName: v.flock.name,
      notes: v.notes,
    }))

    // Farm metrics summary
    const activeFlocksCount = flocks.filter(f => f.status !== 'COMPLETED' && f.status !== 'SOLD').length
    const totalBirdsCount = flocks.reduce((sum, f) => sum + f.currentQuantity, 0)

    return NextResponse.json({
      month,
      year,
      flockPerformance,
      costBreakdown,
      forecast,
      avgDailyEggs,
      dailyEggProduction,
      monthlySummary: {
        totalEggs,
        totalExpenses,
        totalIncome,
        netProfit: totalIncome - totalExpenses,
        incomeByCategory: incomeGroups.map((g) => ({
          category: g.category,
          amount: g._sum.amount ?? 0,
        })),
      },
      previousMonth: {
        totalEggs: prevEggs._sum.totalEggs ?? 0,
        totalExpenses: prevExpenses._sum.amount ?? 0,
        totalIncome: prevIncomes._sum.amount ?? 0,
      },
      intelligence: {
        totalFeedQty,
        totalFeedCost: aggregateFeedCost,
        feedCostPerEgg,
        fcr,
        layingRate,
        activeFlocksCount,
        totalBirdsCount,
        healthReports: monthlyHealthReports,
        vaccinations: monthlyVaccinations,
      }
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to load report analytics' }, { status: 500 })
  }
}
