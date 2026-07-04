'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import {
  Bird, Egg, Wheat, DollarSign, TrendingUp, TrendingDown,
  Loader2, CreditCard, RefreshCw,
  CheckCircle2, Circle, AlertTriangle, Activity, ArrowUpRight,
  HeartPulse, Package,
} from 'lucide-react'
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { ForecastChart } from '@/components/dashboard/forecast-chart'
import { SmartAlerts } from '@/components/dashboard/smart-alerts'
import { type SmartAlert, type ForecastDataPoint } from '@/lib/insights'

interface KpiData {
  totalBirds: number
  eggsToday: number
  damagedToday: number
  mortalityRate: number
  feedConsumption: number
  feedCost: number
  revenue: number
}

interface PendingTask {
  id: string
  title: string
  dueDate: string | null
  status: string
  assignedTo: { name: string } | null
}

interface FlockSummary {
  id: string
  name: string
  breed: string
  currentQuantity: number
  status: string
  arrivalDate: string
}

interface LowStockItem {
  id: string
  name: string
  quantity: number
  minStock: number
  unit: string
  category: string
}

interface ActivityItem {
  type: string
  description: string
  date: string
}

interface FinanceComparison {
  totalIncome: number
  totalExpense: number
  expenseByCategory: Array<{ category: string; amount: number }>
}

interface SmartInsights {
  fcr: number
  feedPerBirdDaily: number
  costPerEgg: number
  forecastNextWeekEggs: number
  forecastNextWeekTrays: number
  mortalityAnomaly: {
    status: 'NORMAL' | 'WARNING' | 'CRITICAL'
    message: string
    details: string
  }
}

interface DashboardData {
  kpis: KpiData
  smartInsights: SmartInsights
  charts: {
    eggTrend: Array<{ date: string; eggs: number; damaged: number }>
    feedTrend: Array<{ date: string; quantity: number; cost: number }>
    mortalityTrend: Array<{ date: string; deaths: number }>
  }
  smartAlerts: SmartAlert[]
  forecastChart: ForecastDataPoint[]
  pendingTasks: PendingTask[]
  flocks: FlockSummary[]
  lowStock: LowStockItem[]
  recentActivity: ActivityItem[]
  financeComparison: FinanceComparison
}

interface KpiConfig {
  key: keyof KpiData
  label: string
  icon: React.ElementType
  bgColor: string
  iconColor: string
  format: (v: number) => string
  isBad?: boolean
}

const kpiConfig: KpiConfig[] = [
  { key: 'totalBirds', label: 'Total Birds', icon: Bird, bgColor: 'bg-green-50', iconColor: 'text-green-600', format: (v) => v.toLocaleString() },
  { key: 'eggsToday', label: 'Eggs Today', icon: Egg, bgColor: 'bg-amber-50', iconColor: 'text-amber-600', format: (v) => v.toLocaleString() },
  { key: 'mortalityRate', label: 'Mortality Rate', icon: HeartPulse, bgColor: 'bg-rose-50', iconColor: 'text-rose-500', format: (v) => v.toFixed(1) + '%', isBad: true },
  { key: 'feedConsumption', label: 'Feed Consumption (30d)', icon: Wheat, bgColor: 'bg-blue-50', iconColor: 'text-blue-600', format: (v) => v.toLocaleString() + ' kg' },
  { key: 'revenue', label: 'Revenue (30d)', icon: DollarSign, bgColor: 'bg-violet-50', iconColor: 'text-violet-600', format: (v) => '$' + v.toLocaleString() },
]

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '12px', background: '#fff', padding: '8px 12px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      {payload.map((entry: any) => (
        <p key={entry.dataKey} style={{ color: entry.color }}>
          {entry.name}: <span className="font-semibold">{entry.value?.toLocaleString()}</span>
        </p>
      ))}
    </div>
  )
}

function FarmHealthScore({ kpis }: { kpis: KpiData }) {
  const avgLayingRate = kpis.totalBirds > 0 ? (kpis.eggsToday / kpis.totalBirds) * 100 : 0
  const score = Math.max(0, Math.min(100, Math.round(
    100 - (kpis.mortalityRate * 5) + Math.min(avgLayingRate, 20)
  )))

  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444'
  const label = score >= 80 ? 'Excellent' : score >= 60 ? 'Fair' : 'Critical'
  const bgLabel = score >= 80 ? 'bg-green-100 text-green-700' : score >= 60 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'

  const radius = 36
  const circumference = 2 * Math.PI * radius
  const dash = (score / 100) * circumference

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.28 }}
      className="section-card p-6 flex flex-col justify-between"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-gray-900">Farm Health Score</h3>
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${bgLabel}`}>{label}</span>
      </div>

      <div className="flex items-center gap-6">
        <div className="relative flex-shrink-0">
          <svg width="100" height="100" viewBox="0 0 100 100" className="-rotate-90">
            <circle cx="50" cy="50" r={radius} fill="none" stroke="#f3f4f6" strokeWidth="10" />
            <circle
              cx="50" cy="50" r={radius}
              fill="none"
              stroke={color}
              strokeWidth="10"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeLinecap="round"
              style={{ transition: 'stroke-dasharray 1s ease' }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xl font-bold text-gray-900">{score}</span>
          </div>
        </div>

        <div className="space-y-1.5 text-sm text-gray-600">
          <div className="flex justify-between gap-4">
            <span>Mortality Rate</span>
            <span className="font-semibold text-red-500">{kpis.mortalityRate}%</span>
          </div>
          <div className="flex justify-between gap-4">
            <span>Laying Rate</span>
            <span className="font-semibold text-green-600">{avgLayingRate.toFixed(1)}%</span>
          </div>
          <div className="flex justify-between gap-4">
            <span>Score / 100</span>
            <span className="font-semibold" style={{ color }}>{score}</span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

function ERPSmartDiagnostics({ insights }: { insights: SmartInsights }) {
  const { fcr, feedPerBirdDaily, costPerEgg, forecastNextWeekEggs, forecastNextWeekTrays, mortalityAnomaly } = insights

  const isNormal = mortalityAnomaly.status === 'NORMAL'
  const isWarning = mortalityAnomaly.status === 'WARNING'
  const isCritical = mortalityAnomaly.status === 'CRITICAL'

  const anomalyBg = isCritical ? 'bg-red-50 text-red-800 border-red-100' : isWarning ? 'bg-amber-50 text-amber-800 border-amber-100' : 'bg-green-50 text-green-800 border-green-100'
  const anomalyTitleColor = isCritical ? 'text-red-800' : isWarning ? 'text-amber-800' : 'text-green-800'
  const anomalyIconColor = isCritical ? 'text-red-600' : isWarning ? 'text-amber-600' : 'text-green-600'

  let fcrRecommendation = ''
  let fcrBadge = ''
  if (fcr === 0) {
    fcrRecommendation = 'Log egg production and feed logs to track efficiency.'
    fcrBadge = 'bg-gray-100 text-gray-700'
  } else if (fcr < 1.5) {
    fcrRecommendation = 'Unusually high efficiency. Verify if all feed logs are registered.'
    fcrBadge = 'bg-blue-100 text-blue-800'
  } else if (fcr <= 2.2) {
    fcrRecommendation = 'Feed efficiency is optimal. Keep up the current flock management.'
    fcrBadge = 'bg-green-100 text-green-800'
  } else {
    fcrRecommendation = 'High feed conversion ratio. Check for feed wastage and rodent presence.'
    fcrBadge = 'bg-rose-100 text-rose-800'
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="section-card p-6 flex flex-col justify-between lg:col-span-2"
    >
      <div>
        <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-2">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-green-600" />
            <h3 className="text-base font-semibold text-gray-900">ERP Smart Diagnostics</h3>
          </div>
          <span className="text-[10px] text-gray-400 font-mono">PoultryERP Engine v1.0</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Anomaly Detection */}
          <div className={`p-4 rounded-xl border ${anomalyBg} flex flex-col justify-between`}>
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                {isCritical || isWarning ? <AlertTriangle className={`w-4 h-4 ${anomalyIconColor}`} /> : <CheckCircle2 className={`w-4 h-4 ${anomalyIconColor}`} />}
                <span className="text-xs font-bold uppercase tracking-wider">Mortality Status</span>
              </div>
              <p className={`text-sm font-semibold ${anomalyTitleColor}`}>{mortalityAnomaly.message}</p>
              <p className="text-xs mt-1 text-gray-600 opacity-90">{mortalityAnomaly.details}</p>
            </div>
          </div>

          {/* Egg Production Forecast */}
          <div className="p-4 rounded-xl border border-gray-100 bg-gray-50 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1.5 text-gray-500">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-bold uppercase tracking-wider">7-Day Forecast</span>
              </div>
              <p className="text-lg font-bold text-gray-900">
                {forecastNextWeekEggs.toLocaleString()} <span className="text-sm font-normal text-gray-500">eggs</span>
              </p>
              <p className="text-xs text-gray-600 mt-1">
                Approx. <strong className="text-gray-900">{forecastNextWeekTrays} trays</strong> based on last 7 days.
              </p>
            </div>
          </div>

          {/* Feed Efficiency (FCR) */}
          <div className="p-4 rounded-xl border border-gray-100 bg-gray-50 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2 text-gray-500">
                  <Wheat className="w-4 h-4 text-amber-600" />
                  <span className="text-xs font-bold uppercase tracking-wider">Feed Efficiency</span>
                </div>
                {fcr > 0 && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${fcrBadge}`}>
                    FCR: {fcr.toFixed(2)}
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold text-gray-900">
                {fcr > 0 ? `${fcr.toFixed(2)} kg / dozen` : 'N/A'}
              </p>
              <p className="text-xs text-gray-600 mt-1">{fcrRecommendation}</p>
            </div>
          </div>

          {/* Production Cost Engine */}
          <div className="p-4 rounded-xl border border-gray-100 bg-gray-50 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1.5 text-gray-500">
                <DollarSign className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-bold uppercase tracking-wider">Cost Engine</span>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-600">Feed/Bird/Day:</span>
                  <span className="font-semibold text-gray-900">
                    {feedPerBirdDaily > 0 ? `${feedPerBirdDaily.toFixed(0)}g` : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-600">Cost/Egg (30d):</span>
                  <span className="font-semibold text-gray-900">
                    {costPerEgg > 0 ? `$${costPerEgg.toFixed(2)}` : 'N/A'}
                  </span>
                </div>
              </div>
              <p className="text-[10px] text-gray-400 mt-2">Calculated dynamically based on 30-day feed & expense logs.</p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}


function formatDueDate(dateStr: string | null) {
  if (!dateStr) return null
  const d = new Date(dateStr)
  const now = new Date()
  const isOverdue = d < now
  const diff = d.getTime() - now.getTime()
  const days = Math.ceil(diff / 86400000)
  if (isOverdue) return { label: `${Math.abs(days)}d overdue`, isOverdue: true }
  if (days === 0) return { label: 'Due today', isOverdue: false }
  if (days === 1) return { label: 'Due tomorrow', isOverdue: false }
  return { label: `${days}d left`, isOverdue: false }
}

const statusColors: Record<string, string> = {
  GROWING: 'badge-blue',
  LAYING: 'badge-green',
  SOLD: 'badge-yellow',
  COMPLETED: 'badge-gray',
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [previousKpis, setPreviousKpis] = useState<KpiData | null>(null)
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())
  const [secondsAgo, setSecondsAgo] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/dashboard')
      if (!res.ok) return
      const d: DashboardData = await res.json()
      setData((prev) => {
        if (prev) setPreviousKpis(prev.kpis)
        return d
      })
      setLastUpdated(new Date())
      setSecondsAgo(0)
    } catch {
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    intervalRef.current = setInterval(fetchData, 60_000)
    timerRef.current = setInterval(() => setSecondsAgo((s) => s + 1), 1_000)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [fetchData])

  const handleToggleTask = async (taskId: string) => {
    try {
      const res = await fetch('/api/tasks', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: taskId, status: 'COMPLETED' }),
      })
      if (res.ok) fetchData()
    } catch {
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-green-500" />
      </div>
    )
  }

  const kpis = data?.kpis
  const charts = data?.charts

  const getDelta = (key: keyof KpiData) => {
    if (!kpis || !previousKpis) return null
    const current = kpis[key]
    const previous = previousKpis[key]
    if (previous === 0) return null
    const diff = current - previous
    const pct = ((diff / previous) * 100).toFixed(1)
    return { diff, pct: parseFloat(pct) }
  }

  const quickActions = [
    { label: 'Log Eggs', href: '/eggs', icon: Egg, color: 'text-amber-600 bg-amber-50 hover:bg-amber-100 border-amber-200' },
    { label: 'Log Feed', href: '/feed', icon: Wheat, color: 'text-blue-600 bg-blue-50 hover:bg-blue-100 border-blue-200' },
    { label: 'Log Expense', href: '/finance', icon: CreditCard, color: 'text-violet-600 bg-violet-50 hover:bg-violet-100 border-violet-200' },
    { label: 'Log Health', href: '/health', icon: HeartPulse, color: 'text-rose-600 bg-rose-50 hover:bg-rose-100 border-rose-200' },
  ]

  return (
    <div className="space-y-6">
      {/* Header row: title + last updated */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Overview</h2>
          <p className="text-sm text-gray-500 mt-0.5">Welcome back. Here&apos;s what&apos;s happening on your farm.</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Updated {secondsAgo < 5 ? 'just now' : `${secondsAgo}s ago`}</span>
        </div>
      </div>

      {/* Quick Action Bar */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="flex items-center gap-3 flex-wrap"
      >
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Quick Actions</span>
        {quickActions.map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-medium transition-all ${action.color}`}
          >
            <action.icon className="w-4 h-4" />
            {action.label}
          </Link>
        ))}
      </motion.div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpiConfig.map((kpi, i) => {
          const delta = getDelta(kpi.key)
          const isPositive = delta && (kpi.isBad ? delta.diff < 0 : delta.diff > 0)
          const isNegative = delta && (kpi.isBad ? delta.diff > 0 : delta.diff < 0)

          return (
            <motion.div
              key={kpi.key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="kpi-card"
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl ${kpi.bgColor} flex items-center justify-center`}>
                  <kpi.icon className={`w-5 h-5 ${kpi.iconColor}`} />
                </div>
                {delta ? (
                  <span className={`flex items-center gap-0.5 text-xs font-semibold rounded-full px-2 py-0.5 ${isPositive ? 'bg-green-50 text-green-600' : isNegative ? 'bg-red-50 text-red-500' : 'bg-gray-50 text-gray-400'
                    }`}>
                    {delta.diff > 0 ? <TrendingUp className="w-3 h-3" /> : delta.diff < 0 ? <TrendingDown className="w-3 h-3" /> : null}
                    {delta.diff > 0 ? '+' : ''}{delta.pct}%
                  </span>
                ) : (
                  kpi.isBad
                    ? <TrendingDown className="w-4 h-4 text-red-400" />
                    : <TrendingUp className="w-4 h-4 text-green-400" />
                )}
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {kpis ? kpi.format(kpis[kpi.key]) : '—'}
              </p>
              <p className="text-sm text-gray-500 mt-1">{kpi.label}</p>
            </motion.div>
          )
        })}
      </div>

      {/* Smart Diagnostics & Farm Health Score */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {kpis && <FarmHealthScore kpis={kpis} />}
        {data?.smartInsights && <ERPSmartDiagnostics insights={data.smartInsights} />}
      </div>

      {/* AI Smart Alerts */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.31 }}
        className="section-card p-6"
      >
        <div className="flex items-center gap-2 mb-4 border-b border-gray-100 pb-2">
          <Activity className="w-5 h-5 text-indigo-600" />
          <h3 className="text-base font-semibold text-gray-900">Intelligent Farm Alerts</h3>
        </div>
        {data?.smartAlerts && <SmartAlerts alerts={data.smartAlerts} />}
      </motion.div>

      {/* AI Forecasting Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Egg Production Forecast */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.32 }}
          className="section-card p-6"
        >
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-semibold text-gray-900">AI Egg Production Forecast</h3>
          </div>
          {data?.forecastChart && <ForecastChart data={data.forecastChart} />}
        </motion.div>

        {/* Existing Egg Trend */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.34 }}
          className="section-card p-6"
        >
          <h3 className="text-base font-semibold text-gray-900 mb-4">Historical Egg Production</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts?.eggTrend ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} tickFormatter={(d) => d.slice(5)} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="eggs" stroke="#22c55e" strokeWidth={2.5} dot={{ r: 3, fill: '#22c55e' }} name="Good Eggs" />
                <Line type="monotone" dataKey="damaged" stroke="#ef4444" strokeWidth={2} dot={{ r: 2.5, fill: '#ef4444' }} strokeDasharray="5 5" name="Damaged" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.36 }} className="section-card p-6">
          <h3 className="text-base font-semibold text-gray-900 mb-4">Feed Consumption</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts?.feedTrend ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} tickFormatter={(d) => d.slice(5)} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="quantity" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Feed (kg)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="section-card p-6">
          <h3 className="text-base font-semibold text-gray-900 mb-4">Mortality Trend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts?.mortalityTrend ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} tickFormatter={(d) => d.slice(5)} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="deaths" stroke="#ef4444" fill="#fecaca" strokeWidth={2} name="Deaths" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Bottom Row: Pending Tasks + Low Stock + Recent Activity + Finance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pending Tasks */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.44 }}
          className="section-card p-6 lg:col-span-1"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-gray-900">Pending Tasks</h3>
            <Link href="/tasks" className="text-xs text-green-600 hover:text-green-700 font-medium flex items-center gap-1">
              View all <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          {data?.pendingTasks && data.pendingTasks.length > 0 ? (
            <div className="space-y-2">
              {data.pendingTasks.map((task) => {
                const due = formatDueDate(task.dueDate)
                return (
                  <div key={task.id} className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-gray-50 transition-colors group">
                    <button onClick={() => handleToggleTask(task.id)} className="mt-0.5 flex-shrink-0">
                      <Circle className="w-4 h-4 text-gray-300 group-hover:text-green-500 transition-colors" />
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{task.title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {due && (
                          <span className={`text-xs font-medium ${due.isOverdue ? 'text-red-500' : 'text-amber-600'}`}>
                            {due.label}
                          </span>
                        )}
                        {task.assignedTo && (
                          <span className="text-xs text-gray-400">{task.assignedTo.name}</span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-gray-400">
              <CheckCircle2 className="w-8 h-8 mb-2" />
              <p className="text-sm">All tasks completed</p>
            </div>
          )}
        </motion.div>

        {/* Active Flocks */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.48 }}
          className="section-card p-6 lg:col-span-1"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-gray-900">Active Flocks</h3>
            <Link href="/flocks" className="text-xs text-green-600 hover:text-green-700 font-medium flex items-center gap-1">
              Manage <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          {data?.flocks && data.flocks.length > 0 ? (
            <div className="space-y-2">
              {data.flocks.slice(0, 5).map((flock) => (
                <div key={flock.id} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center flex-shrink-0">
                      <Bird className="w-4 h-4 text-green-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{flock.name}</p>
                      <p className="text-xs text-gray-400 truncate">{flock.breed} &middot; {flock.currentQuantity.toLocaleString()} birds</p>
                    </div>
                  </div>
                  <span className={`badge ${statusColors[flock.status] || 'badge-gray'} flex-shrink-0`}>{flock.status}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-gray-400">
              <Bird className="w-8 h-8 mb-2" />
              <p className="text-sm">No flocks yet</p>
              <Link href="/flocks" className="text-xs text-green-600 mt-2 hover:underline">Add your first flock</Link>
            </div>
          )}
        </motion.div>

        {/* Low Stock Alerts */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.52 }}
          className="section-card p-6 lg:col-span-1"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-gray-900">Low Stock Alerts</h3>
            <Link href="/inventory" className="text-xs text-green-600 hover:text-green-700 font-medium flex items-center gap-1">
              Inventory <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          {data?.lowStock && data.lowStock.length > 0 ? (
            <div className="space-y-2">
              {data.lowStock.slice(0, 5).map((item) => {
                const ratio = item.minStock > 0 ? item.quantity / item.minStock : 1
                const isCritical = ratio <= 0.5
                return (
                  <div key={item.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-gray-50 transition-colors">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${isCritical ? 'bg-red-50' : 'bg-amber-50'
                      }`}>
                      <AlertTriangle className={`w-4 h-4 ${isCritical ? 'text-red-500' : 'text-amber-500'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-gray-800 truncate">{item.name}</p>
                        <span className={`text-xs font-semibold ${isCritical ? 'text-red-500' : 'text-amber-600'}`}>
                          {item.quantity} / {item.minStock} {item.unit}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-100 rounded-full mt-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isCritical ? 'bg-red-500' : 'bg-amber-500'}`}
                          style={{ width: `${Math.min(ratio * 100, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-gray-400">
              <Package className="w-8 h-8 mb-2" />
              <p className="text-sm">All items well stocked</p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Bottom Row 2: Finance Comparison */}
      <div className="grid grid-cols-1 gap-6">
        {/* Finance Comparison */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="section-card p-6"
        >
          <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-2">
            <h3 className="text-base font-semibold text-gray-900">Revenue vs Expenses (30d)</h3>
            <Link href="/finance" className="text-xs text-green-600 hover:text-green-700 font-medium flex items-center gap-1">
              Details <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          {data?.financeComparison ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Balance Sheet</p>
                <div className="space-y-4">
                  <div className="bg-green-50/50 p-3 rounded-xl border border-green-100/50 flex justify-between items-center">
                    <div>
                      <p className="text-xs text-green-800">Total Revenue</p>
                      <p className="text-xl font-bold text-green-600">${data.financeComparison.totalIncome.toLocaleString()}</p>
                    </div>
                    <TrendingUp className="w-6 h-6 text-green-500 opacity-60" />
                  </div>
                  <div className="bg-red-50/50 p-3 rounded-xl border border-red-100/50 flex justify-between items-center">
                    <div>
                      <p className="text-xs text-red-800">Total Expenses</p>
                      <p className="text-xl font-bold text-red-500">${data.financeComparison.totalExpense.toLocaleString()}</p>
                    </div>
                    <TrendingDown className="w-6 h-6 text-red-500 opacity-60" />
                  </div>
                  <div className={`p-3 rounded-xl border flex justify-between items-center ${
                    data.financeComparison.totalIncome - data.financeComparison.totalExpense >= 0
                      ? 'bg-blue-50/50 border-blue-100/50' : 'bg-rose-50/50 border-rose-100/50'
                  }`}>
                    <div>
                      <p className="text-xs text-gray-800">Net Profit / Loss</p>
                      <p className={`text-xl font-bold ${
                        data.financeComparison.totalIncome - data.financeComparison.totalExpense >= 0
                          ? 'text-blue-600' : 'text-rose-500'
                      }`}>
                        ${(data.financeComparison.totalIncome - data.financeComparison.totalExpense).toLocaleString()}
                      </p>
                    </div>
                    <DollarSign className="w-6 h-6 text-gray-500 opacity-60" />
                  </div>
                </div>
              </div>

              {data.financeComparison.expenseByCategory.length > 0 ? (
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Expense Breakdown</p>
                  <div className="space-y-3 bg-gray-50/50 p-4 rounded-xl border border-gray-100/50">
                    {data.financeComparison.expenseByCategory.slice(0, 4).map((e) => {
                      const pct = data.financeComparison.totalExpense > 0
                        ? (e.amount / data.financeComparison.totalExpense) * 100 : 0
                      return (
                        <div key={e.category} className="space-y-1">
                          <div className="flex justify-between text-xs font-medium text-gray-700">
                            <span>{e.category}</span>
                            <span>${e.amount.toLocaleString()} ({pct.toFixed(0)}%)</span>
                          </div>
                          <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-violet-600 rounded-full transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-gray-400 border border-dashed border-gray-200 rounded-xl bg-gray-50/30">
                  <Package className="w-8 h-8 mb-2" />
                  <p className="text-xs">No expense breakdown available</p>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-gray-400">
              <DollarSign className="w-8 h-8 mb-2" />
              <p className="text-sm">No financial data yet</p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
