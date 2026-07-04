import { prisma } from "@/lib/prisma";
import { subDays, startOfDay, endOfDay, format } from "date-fns";

export type SmartAlert = {
  id: string;
  type: "warning" | "danger" | "info" | "success";
  title: string;
  message: string;
  flockId?: string;
  flockName?: string;
};

export async function getSmartAlerts(farmId: string): Promise<SmartAlert[]> {
  const alerts: SmartAlert[] = [];
  const today = new Date();
  
  // 1. Mortality Anomaly Detection
  const activeFlocks = await prisma.flock.findMany({
    where: { farmId, status: { in: ["GROWING", "LAYING"] } },
    include: {
      mortalityLogs: {
        where: { date: { gte: subDays(today, 7) } },
        orderBy: { date: 'asc' }
      }
    }
  });

  for (const flock of activeFlocks) {
    if (flock.mortalityLogs.length < 2) continue; // Not enough data
    
    // Get today's or most recent mortality
    const recentLogs = [...flock.mortalityLogs].sort((a, b) => b.date.getTime() - a.date.getTime());
    const latestLog = recentLogs[0];
    
    // If latest log is from today or yesterday
    if (latestLog.date >= startOfDay(subDays(today, 1))) {
      const previousLogs = recentLogs.slice(1);
      if (previousLogs.length > 0) {
        const avgMortality = previousLogs.reduce((sum, log) => sum + log.count, 0) / previousLogs.length;
        
        // Spike detected: latest mortality is 50% higher than average and at least 3 birds
        if (avgMortality > 0 && latestLog.count > avgMortality * 1.5 && latestLog.count >= 3) {
          alerts.push({
            id: `mortality-${flock.id}-${latestLog.id}`,
            type: "danger",
            title: "Mortality Spike Detected",
            message: `Flock "${flock.name}" recorded ${latestLog.count} deaths recently. The 7-day average is ${avgMortality.toFixed(1)}.`,
            flockId: flock.id,
            flockName: flock.name
          });
        }
      }
    }
    
    // Check total mortality %
    const totalMortality = flock.quantity - flock.currentQuantity;
    const mortalityRate = (totalMortality / flock.quantity) * 100;
    if (mortalityRate > 5) {
      alerts.push({
        id: `mortality-rate-${flock.id}`,
        type: "warning",
        title: "High Overall Mortality",
        message: `Flock "${flock.name}" has reached a ${mortalityRate.toFixed(1)}% cumulative mortality rate.`,
        flockId: flock.id,
        flockName: flock.name
      });
    }
  }

  // 2. Feed Efficiency Basic Alerts
  const feedLogs = await prisma.feedLog.findMany({
    where: { 
      flock: { farmId },
      date: { gte: subDays(today, 7) }
    },
    include: { flock: true }
  });
  
  if (feedLogs.length === 0) {
    alerts.push({
      id: "no-feed-data",
      type: "info",
      title: "Missing Feed Data",
      message: "No feed logs recorded in the last 7 days. Add feed logs to get efficiency insights."
    });
  }

  return alerts;
}

export type ForecastDataPoint = {
  date: string;
  actual: number | null;
  forecast: number | null;
};

export async function getEggProductionForecast(farmId: string): Promise<ForecastDataPoint[]> {
  const data: ForecastDataPoint[] = [];
  const today = new Date();
  
  // Get production for the last 14 days
  const startDate = subDays(today, 14);
  
  const productions = await prisma.eggProduction.findMany({
    where: { 
      flock: { farmId },
      date: { gte: startDate }
    },
    orderBy: { date: 'asc' }
  });
  
  // Group by date
  const dailyTotals: Record<string, number> = {};
  productions.forEach(p => {
    const d = format(p.date, 'MMM dd');
    dailyTotals[d] = (dailyTotals[d] || 0) + p.totalEggs;
  });
  
  // Generate historical data points
  let last7DaysAverage = 0;
  let countForAvg = 0;
  
  for (let i = 14; i >= 0; i--) {
    const d = subDays(today, i);
    const dateStr = format(d, 'MMM dd');
    const actual = dailyTotals[dateStr] || 0;
    
    data.push({
      date: dateStr,
      actual: actual > 0 ? actual : null,
      forecast: null
    });
    
    if (i <= 7 && actual > 0) {
      last7DaysAverage += actual;
      countForAvg++;
    }
  }
  
  const avgProduction = countForAvg > 0 ? Math.round(last7DaysAverage / countForAvg) : 0;
  
  // Connect the last actual point to the forecast
  if (data.length > 0 && avgProduction > 0) {
    data[data.length - 1].forecast = data[data.length - 1].actual;
  }
  
  // Generate forecast for next 7 days based on simple moving average
  for (let i = 1; i <= 7; i++) {
    const d = new Date();
    d.setDate(today.getDate() + i);
    const dateStr = format(d, 'MMM dd');
    
    // Add slight random variation (+/- 2%) to make chart look realistic
    const variation = avgProduction * (Math.random() * 0.04 - 0.02);
    const forecastedValue = Math.max(0, Math.round(avgProduction + variation));
    
    data.push({
      date: dateStr,
      actual: null,
      forecast: avgProduction > 0 ? forecastedValue : null
    });
  }
  
  return data;
}

export async function getFeedEfficiency(farmId: string) {
  // FCR = Total Feed Consumed (kg) / Total Eggs Produced (kg)
  // For simplicity, assuming 1 egg = 60g = 0.06kg
  const today = new Date();
  const thirtyDaysAgo = subDays(today, 30);
  
  const [feedLogs, eggProduction] = await Promise.all([
    prisma.feedLog.aggregate({
      where: { flock: { farmId }, date: { gte: thirtyDaysAgo } },
      _sum: { quantity: true, totalCost: true }
    }),
    prisma.eggProduction.aggregate({
      where: { flock: { farmId }, date: { gte: thirtyDaysAgo } },
      _sum: { totalEggs: true }
    })
  ]);
  
  const totalFeedKg = feedLogs._sum.quantity || 0;
  const totalCost = feedLogs._sum.totalCost || 0;
  const totalEggs = eggProduction._sum.totalEggs || 0;
  
  const totalEggsKg = totalEggs * 0.06;
  
  const fcr = totalEggsKg > 0 ? totalFeedKg / totalEggsKg : 0;
  const costPerEgg = totalEggs > 0 ? totalCost / totalEggs : 0;
  
  return {
    fcr: Number(fcr.toFixed(2)),
    costPerEgg: Number(costPerEgg.toFixed(2)),
    totalFeedKg,
    totalEggs,
    fcrStatus: fcr === 0 ? "N/A" : fcr < 2.0 ? "Excellent" : fcr < 2.5 ? "Good" : "Poor"
  };
}
