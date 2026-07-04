import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { getSmartAlerts, getEggProductionForecast, getFeedEfficiency } from '@/lib/insights'

export async function GET() {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')

    if (!farmId) {
      return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })
    }

    const totalBirds = await prisma.flock.aggregate({
      where: { farmId, deletedAt: null, status: { in: ['GROWING', 'LAYING'] } },
      _sum: { currentQuantity: true },
    })

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const eggsToday = await prisma.eggProduction.aggregate({
      where: {
        flock: { farmId },
        date: { gte: today, lt: tomorrow },
      },
      _sum: { totalEggs: true, damagedEggs: true },
    })

    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const mortalityLast30 = await prisma.mortalityLog.aggregate({
      where: {
        flock: { farmId },
        date: { gte: thirtyDaysAgo },
      },
      _sum: { count: true },
    })

    const totalFlockQuantity = await prisma.flock.aggregate({
      where: { farmId, deletedAt: null },
      _sum: { quantity: true },
    })

    const mortalityRate = totalFlockQuantity._sum.quantity
      ? ((mortalityLast30._sum.count ?? 0) / totalFlockQuantity._sum.quantity * 100).toFixed(1)
      : '0'

    const feedThisMonth = await prisma.feedLog.aggregate({
      where: {
        flock: { farmId },
        date: { gte: thirtyDaysAgo },
      },
      _sum: { quantity: true, totalCost: true },
    })

    const revenueThisMonth = await prisma.income.aggregate({
      where: {
        farmId,
        date: { gte: thirtyDaysAgo },
      },
      _sum: { amount: true },
    })

    const fourteenDaysAgo = new Date()
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14)

    const eggTrend = await prisma.eggProduction.findMany({
      where: {
        flock: { farmId },
        date: { gte: fourteenDaysAgo },
      },
      orderBy: { date: 'asc' },
    })

    const eggChartData: Record<string, { date: string; eggs: number; damaged: number }> = {}
    eggTrend.forEach((e) => {
      const key = e.date.toISOString().split('T')[0]
      if (!eggChartData[key]) eggChartData[key] = { date: key, eggs: 0, damaged: 0 }
      eggChartData[key].eggs += e.totalEggs
      eggChartData[key].damaged += e.damagedEggs
    })

    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const feedTrend = await prisma.feedLog.findMany({
      where: {
        flock: { farmId },
        date: { gte: sevenDaysAgo },
      },
      include: { feedType: true },
      orderBy: { date: 'asc' },
    })

    const feedChartData: Record<string, { date: string; quantity: number; cost: number }> = {}
    feedTrend.forEach((f) => {
      const key = f.date.toISOString().split('T')[0]
      if (!feedChartData[key]) feedChartData[key] = { date: key, quantity: 0, cost: 0 }
      feedChartData[key].quantity += f.quantity
      feedChartData[key].cost += f.totalCost
    })

    const mortalityTrend = await prisma.mortalityLog.findMany({
      where: {
        flock: { farmId },
        date: { gte: fourteenDaysAgo },
      },
      orderBy: { date: 'asc' },
    })

    const mortalityChartData: Record<string, { date: string; deaths: number }> = {}
    mortalityTrend.forEach((m) => {
      const key = m.date.toISOString().split('T')[0]
      if (!mortalityChartData[key]) mortalityChartData[key] = { date: key, deaths: 0 }
      mortalityChartData[key].deaths += m.count
    })

    const pendingTasks = await prisma.task.findMany({
      where: { farmId, status: 'PENDING' },
      orderBy: { dueDate: 'asc' },
      take: 5,
      include: {
        assignedTo: { select: { name: true } },
      },
    })

    const inventoryItems = await prisma.inventoryItem.findMany({
      where: { farmId, minStock: { gt: 0 } },
      orderBy: { quantity: 'asc' },
    })

    const filteredLowStock = inventoryItems.filter((item) => item.quantity <= item.minStock)

    const flocks = await prisma.flock.findMany({
      where: { farmId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    })

    const recentEggs = await prisma.eggProduction.findMany({
      where: { flock: { farmId } },
      orderBy: { date: 'desc' },
      take: 5,
      include: { flock: { select: { name: true } } },
    })

    const recentFeed = await prisma.feedLog.findMany({
      where: { flock: { farmId } },
      orderBy: { date: 'desc' },
      take: 5,
      include: { flock: { select: { name: true } }, feedType: { select: { name: true } } },
    })

    const recentMortality = await prisma.mortalityLog.findMany({
      where: { flock: { farmId } },
      orderBy: { date: 'desc' },
      take: 5,
      include: { flock: { select: { name: true } } },
    })

    const activities: Array<{ type: string; description: string; date: string }> = []

    recentEggs.forEach((e) => {
      activities.push({
        type: 'eggs',
        description: `${e.totalEggs} eggs (${e.damagedEggs} damaged) — ${e.flock.name}`,
        date: e.date.toISOString(),
      })
    })

    recentFeed.forEach((f) => {
      activities.push({
        type: 'feed',
        description: `${f.quantity} kg ${f.feedType.name} — ${f.flock.name}`,
        date: f.date.toISOString(),
      })
    })

    recentMortality.forEach((m) => {
      activities.push({
        type: 'mortality',
        description: `${m.count} deaths${m.reason ? ` (${m.reason})` : ''} — ${m.flock.name}`,
        date: m.date.toISOString(),
      })
    })

    activities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    const expenseThisMonth = await prisma.expense.aggregate({
      where: { farmId, date: { gte: thirtyDaysAgo } },
      _sum: { amount: true },
    })

    const expenseByCategory = await prisma.expense.groupBy({
      by: ['category'],
      where: { farmId, date: { gte: thirtyDaysAgo } },
      _sum: { amount: true },
    })

    // Calculate total eggs produced in the last 30 days
    const eggsLast30 = await prisma.eggProduction.aggregate({
      where: {
        flock: { farmId, deletedAt: null },
        date: { gte: thirtyDaysAgo },
      },
      _sum: { totalEggs: true },
    })
    const totalEggs30d = eggsLast30._sum.totalEggs ?? 0

    // Feed Conversion Ratio (FCR) - kg of feed per dozen eggs
    const fcr = totalEggs30d > 0 ? ((feedThisMonth._sum.quantity ?? 0) / (totalEggs30d / 12)) : 0

    // Feed per bird daily in grams
    const currentBirds = totalBirds._sum.currentQuantity ?? 0
    const feedPerBirdDaily = currentBirds > 0 ? ((feedThisMonth._sum.quantity ?? 0) * 1000 / (currentBirds * 30)) : 0

    // Production cost per egg (total operational expenses in 30d / total eggs in 30d)
    const costPerEgg = totalEggs30d > 0 ? ((expenseThisMonth._sum.amount ?? 0) / totalEggs30d) : 0

    // Egg production forecast based on last 7 days
    const eggsLast7 = await prisma.eggProduction.aggregate({
      where: {
        flock: { farmId, deletedAt: null },
        date: { gte: sevenDaysAgo },
      },
      _sum: { totalEggs: true },
    })
    const avgEggsDaily = (eggsLast7._sum.totalEggs ?? 0) / 7
    const forecastNextWeekEggs = Math.round(avgEggsDaily * 7)
    const forecastNextWeekTrays = Math.round(forecastNextWeekEggs / 30)

    // Mortality Anomaly Detection
    const flocksWithRecentMortality = await prisma.flock.findMany({
      where: { farmId, deletedAt: null, status: { in: ['GROWING', 'LAYING'] } },
      include: {
        mortalityLogs: {
          where: { date: { gte: thirtyDaysAgo } },
        },
      },
    })

    let maxFlockMortalityRate = 0
    let anomalyFlockName = ''
    let totalRecentDeaths = 0

    flocksWithRecentMortality.forEach((f) => {
      const deaths = f.mortalityLogs.reduce((sum, m) => sum + m.count, 0)
      totalRecentDeaths += deaths
      const rate = f.quantity > 0 ? (deaths / f.quantity) * 100 : 0
      if (rate > maxFlockMortalityRate) {
        maxFlockMortalityRate = rate
        anomalyFlockName = f.name
      }
    })

    let mortalityAnomalyStatus: 'NORMAL' | 'WARNING' | 'CRITICAL' = 'NORMAL'
    let mortalityAnomalyMessage = 'Mortality levels are within normal parameters.'
    let mortalityAnomalyDetails = 'All active flocks show standard survival rates.'

    if (maxFlockMortalityRate > 5) {
      mortalityAnomalyStatus = 'CRITICAL'
      mortalityAnomalyMessage = `Critical mortality spike detected in ${anomalyFlockName}!`
      mortalityAnomalyDetails = `Mortality rate is at ${maxFlockMortalityRate.toFixed(1)}% over the last 30 days. Inspect housing conditions and water supply immediately.`
    } else if (maxFlockMortalityRate > 2) {
      mortalityAnomalyStatus = 'WARNING'
      mortalityAnomalyMessage = `Elevated mortality in flock ${anomalyFlockName}.`
      mortalityAnomalyDetails = `Flock mortality rate is ${maxFlockMortalityRate.toFixed(1)}% in the last 30 days. Monitor for signs of disease.`
    } else if (totalRecentDeaths > 0) {
      mortalityAnomalyDetails = `Total of ${totalRecentDeaths} deaths recorded across flocks in the last 30 days.`
    }

    const insightsData = await getFeedEfficiency(farmId)
    const smartAlerts = await getSmartAlerts(farmId)
    const forecastChart = await getEggProductionForecast(farmId)

    const smartInsights = {
      fcr: insightsData.fcr,
      feedPerBirdDaily,
      costPerEgg: insightsData.costPerEgg,
      forecastNextWeekEggs,
      forecastNextWeekTrays,
      mortalityAnomaly: {
        status: mortalityAnomalyStatus,
        message: mortalityAnomalyMessage,
        details: mortalityAnomalyDetails,
      },
    }

    return NextResponse.json({
      smartInsights,
      kpis: {
        totalBirds: totalBirds._sum.currentQuantity ?? 0,
        eggsToday: eggsToday._sum.totalEggs ?? 0,
        damagedToday: eggsToday._sum.damagedEggs ?? 0,
        mortalityRate: parseFloat(mortalityRate),
        feedConsumption: feedThisMonth._sum.quantity ?? 0,
        feedCost: feedThisMonth._sum.totalCost ?? 0,
        revenue: revenueThisMonth._sum.amount ?? 0,
      },
      smartAlerts,
      forecastChart,
      charts: {
        eggTrend: Object.values(eggChartData),
        feedTrend: Object.values(feedChartData),
        mortalityTrend: Object.values(mortalityChartData),
      },
      pendingTasks: pendingTasks.map((t) => ({
        id: t.id,
        title: t.title,
        dueDate: t.dueDate?.toISOString() ?? null,
        status: t.status,
        assignedTo: t.assignedTo,
      })),
      flocks: flocks.map((f) => ({
        id: f.id,
        name: f.name,
        breed: f.breed,
        currentQuantity: f.currentQuantity,
        status: f.status,
        arrivalDate: f.arrivalDate.toISOString(),
      })),
      lowStock: filteredLowStock.map((item) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        minStock: item.minStock,
        unit: item.unit,
        category: item.category,
      })),
      recentActivity: activities.slice(0, 5),
      financeComparison: {
        totalIncome: revenueThisMonth._sum.amount ?? 0,
        totalExpense: expenseThisMonth._sum.amount ?? 0,
        expenseByCategory: expenseByCategory.map((e) => ({
          category: e.category,
          amount: e._sum.amount ?? 0,
        })),
      },
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to load dashboard' }, { status: 500 })
  }
}
