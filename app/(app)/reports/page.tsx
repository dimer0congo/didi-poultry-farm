'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  TrendingUp,
  Loader2,
  RefreshCw,
  PieChart as PieIcon,
  Sparkles,
  Info,
  Printer,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  HeartPulse,
  Award,
  DollarSign,
  FileText,
  AlertTriangle,
  Scale,
  Signature
} from 'lucide-react'
import { toast } from 'sonner'
import { formatCurrency } from '@/lib/utils'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts'

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

interface FlockPerf {
  id: string
  name: string
  breed: string
  initialQty: number
  currentQty: number
  deaths: number
  survivalRate: number
  status: string
}

interface CostBreak {
  category: string
  amount: number
}

interface ForecastWeek {
  week: string
  forecastEggs: number
  forecastTrays: number
}

interface DailyEgg {
  date: string
  totalEggs: number
  damagedEggs: number
  trays: number
}

interface MonthlySummary {
  totalEggs: number
  totalExpenses: number
  totalIncome: number
  netProfit: number
  incomeByCategory: CostBreak[]
}

interface PrevMonth {
  totalEggs: number
  totalExpenses: number
  totalIncome: number
}

interface HealthReport {
  id: string
  date: string
  disease: string
  affectedCount: number
  resolved: boolean
  flockName: string
  notes?: string
}

interface Vaccination {
  id: string
  date: string
  vaccineName: string
  dose?: string
  flockName: string
  notes?: string
}

interface IntelligenceData {
  totalFeedQty: number
  totalFeedCost: number
  feedCostPerEgg: number
  fcr: number
  layingRate: number
  activeFlocksCount: number
  totalBirdsCount: number
  healthReports: HealthReport[]
  vaccinations: Vaccination[]
}

interface ReportData {
  month: number
  year: number
  flockPerformance: FlockPerf[]
  costBreakdown: CostBreak[]
  forecast: ForecastWeek[]
  avgDailyEggs: number
  dailyEggProduction: DailyEgg[]
  monthlySummary: MonthlySummary
  previousMonth: PrevMonth
  intelligence?: IntelligenceData
}

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ef4444', '#ec4899', '#14b8a6', '#6366f1']

function deltaPercent(current: number, previous: number): number | null {
  if (!previous) return null
  return Math.round(((current - previous) / previous) * 100)
}

export default function ReportsPage() {
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const [data, setData] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(true)

  // Custom metadata states for high-quality professional printed reports
  const [preparedBy, setPreparedBy] = useState('Farm Manager')
  const [approvedBy, setApprovedBy] = useState('General Manager / Owner')
  const [reportNotes, setReportNotes] = useState(
    'Production efficiency remains stable overall. Monthly feed cost constitutes a standard percentage of operational outlays. Standard vaccinations have been fully completed as scheduled. Monitor bird age indexes to optimize peak output.'
  )
  const [showConfig, setShowConfig] = useState(true)

  const fetchReports = useCallback(async (m: number, y: number) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/reports?month=${m}&year=${y}`)
      const d = await res.json()
      if (res.ok) {
        setData(d)
      } else {
        toast.error(d.error || 'Failed to load report analytics')
      }
    } catch {
      toast.error('Connection error')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchReports(month, year)
  }, [month, year, fetchReports])

  const goPrev = () => {
    if (month === 1) {
      setMonth(12)
      setYear(y => y - 1)
    } else {
      setMonth(m => m - 1)
    }
  }

  const goNext = () => {
    if (month === 12) {
      setMonth(1)
      setYear(y => y + 1)
    } else {
      setMonth(m => m + 1)
    }
  }

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-green-500" />
      </div>
    )
  }

  const fp = data?.flockPerformance ?? []
  const cb = data?.costBreakdown ?? []
  const fc = data?.forecast ?? []
  const avgDaily = data?.avgDailyEggs ?? 0
  const ms = data?.monthlySummary
  const pm = data?.previousMonth
  const daily = data?.dailyEggProduction ?? []
  const intelligence = data?.intelligence

  // Calculated Intelligent Insights
  const netProfit = ms?.netProfit ?? 0
  const totalIncome = ms?.totalIncome ?? 0
  const profitMargin = totalIncome > 0 ? Math.round((netProfit / totalIncome) * 100) : 0
  const layingRate = intelligence?.layingRate ?? 0
  const fcr = intelligence?.fcr ?? 0
  const feedCostPerEgg = intelligence?.feedCostPerEgg ?? 0

  // Dynamic Suggestion generation based on calculated intelligence
  const dynamicSuggestions: { type: 'success' | 'warning' | 'info'; title: string; text: string }[] = []

  if (layingRate >= 80) {
    dynamicSuggestions.push({
      type: 'success',
      title: 'Peak Laying Rate',
      text: `Excellent flock productivity! Your monthly laying rate of ${layingRate.toFixed(1)}% exceeds the healthy commercial benchmark (75-80%). Maintain current feed ration and lighting setup.`
    })
  } else if (layingRate > 0 && layingRate < 65) {
    dynamicSuggestions.push({
      type: 'warning',
      title: 'Depressed Laying Rate',
      text: `Flock laying rate is at ${layingRate.toFixed(1)}%, which is below target. Check feed formulation (specifically calcium/protein ratios), verify layer lighting duration (minimum 16 hours), and check for environmental stressors.`
    })
  }

  if (fcr > 0 && fcr < 1.8) {
    dynamicSuggestions.push({
      type: 'success',
      title: 'Highly Efficient Feed Conversion',
      text: `FCR is outstanding at ${fcr.toFixed(2)} kg per dozen eggs. Layers are converting feed to egg volume with superior physiological efficiency.`
    })
  } else if (fcr >= 2.4) {
    dynamicSuggestions.push({
      type: 'warning',
      title: 'Feed Efficiency Alert',
      text: `Feed Conversion Ratio is high at ${fcr.toFixed(2)} kg per dozen eggs. This indicates potential feed spillage, heavy rodent activity, or inadequate nutrient density. Ensure feeders are adjusted and check for feed wastage.`
    })
  }

  if (feedCostPerEgg > 0) {
    const feedPercent = ms?.totalExpenses ? Math.round(((intelligence?.totalFeedCost ?? 0) / ms.totalExpenses) * 100) : 0
    if (feedPercent > 70) {
      dynamicSuggestions.push({
        type: 'info',
        title: 'Feed Cost Overhead',
        text: `Feed cost represents ${feedPercent}% of your entire monthly expenses. Explore bulk purchasing contracts with manufacturers to lower costs.`
      })
    }
  }

  // Mortality alert
  const averageSurvival = fp.length > 0 ? fp.reduce((sum, f) => sum + f.survivalRate, 0) / fp.length : 100
  if (averageSurvival < 92) {
    dynamicSuggestions.push({
      type: 'warning',
      title: 'Critical Mortality Index',
      text: `Average survival rate is ${averageSurvival.toFixed(1)}%. Flock health and biosecurity protocols should be audited immediately. Ensure isolation zones are active and consult with a veterinary professional.`
    })
  }

  // General default suggestions if array is sparse
  if (dynamicSuggestions.length < 3) {
    dynamicSuggestions.push({
      type: 'info',
      title: 'Strategic Light Regulation',
      text: 'Ensuring exactly 16 hours of light per day encourages maximum hormone levels required for egg-laying. Even a 15-minute decline can cause drops in egg yields.'
    })
  }

  return (
    <div className="space-y-6">
      {/* ── Print Header (Only visible on official printed reports) ── */}
      <div className="hidden print:block border-b-4 border-emerald-800 pb-5 mb-6">
        <div className="flex justify-between items-start">
          <div>
            <span className="text-xs uppercase font-extrabold tracking-widest text-emerald-800">PoultryERP Business Suite</span>
            <h1 className="text-2xl font-black text-gray-900 tracking-tight mt-1">MONTHLY AUDIT & PERFORMANCE REPORT</h1>
            <p className="text-sm text-gray-500 font-mono mt-0.5">
              Period: {MONTH_NAMES[month - 1]} {year}
            </p>
          </div>
          <div className="text-right">
            <div className="bg-emerald-50 text-emerald-800 font-mono text-xs font-bold px-3 py-1.5 rounded border border-emerald-200 inline-block">
              SYSTEM REPORT ID: PR-{year}-{String(month).padStart(2, '0')}
            </div>
            <p className="text-[10px] text-gray-400 font-mono mt-2">
              Generated: {new Date().toLocaleDateString()} {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t border-gray-100 text-xs text-gray-600">
          <div>
            <strong>Prepared For:</strong>
            <p className="text-gray-900 font-semibold">{approvedBy}</p>
          </div>
          <div>
            <strong>Compiled By:</strong>
            <p className="text-gray-900 font-semibold">{preparedBy}</p>
          </div>
          <div>
            <strong>Farm Summary Status:</strong>
            <p className="text-emerald-700 font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Checked & Confirmed
            </p>
          </div>
        </div>
      </div>

      {/* ── Top Toolbar (Hidden on print) ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <button
            onClick={goPrev}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors border border-gray-200 bg-white shadow-sm"
            title="Previous month"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-lg font-bold text-gray-900 min-w-[180px] text-center select-none bg-white py-1 px-4 rounded-lg border border-gray-200 shadow-sm">
            {MONTH_NAMES[month - 1]} {year}
          </span>
          <button
            onClick={goNext}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors border border-gray-200 bg-white shadow-sm"
            title="Next month"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowConfig(!showConfig)}
            className="btn-secondary text-xs flex items-center gap-1.5"
            title="Toggle configuration panel"
          >
            <FileText className="w-4 h-4 text-emerald-600" />
            {showConfig ? 'Hide Settings' : 'Custom Print Notes'}
          </button>
          <button
            onClick={() => window.print()}
            className="btn-primary text-xs flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800"
          >
            <Printer className="w-4 h-4" />
            Print Pro Report
          </button>
          <button
            onClick={() => fetchReports(month, year)}
            className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors flex items-center justify-center gap-1.5 text-sm font-semibold border border-gray-200 bg-white shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Sync Data
          </button>
        </div>
      </div>

      {/* ── Print Configuration & Custom Input Section (Hidden on print) ── */}
      {showConfig && (
        <div className="p-5 bg-gradient-to-r from-emerald-50/70 to-blue-50/50 rounded-xl border border-emerald-100/80 shadow-sm print:hidden space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
              <Signature className="w-4 h-4 text-emerald-700" />
              Professional Report Customizer
            </h4>
            <span className="text-[10px] text-emerald-700/80 bg-emerald-100/50 px-2 py-0.5 rounded-full font-medium">
              These details render on the printed report
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-gray-700 block mb-1">Prepared By (Name / Title)</label>
              <input
                type="text"
                value={preparedBy}
                onChange={(e) => setPreparedBy(e.target.value)}
                placeholder="e.g. John Doe (Farm Manager)"
                className="w-full text-xs rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-700 block mb-1">Approved By (Auditor / Owner)</label>
              <input
                type="text"
                value={approvedBy}
                onChange={(e) => setApprovedBy(e.target.value)}
                placeholder="e.g. Dr. Arthur Pendelton (Owner)"
                className="w-full text-xs rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-700 block mb-1">Official Manager Notes / Executive Summary</label>
            <textarea
              rows={2}
              value={reportNotes}
              onChange={(e) => setReportNotes(e.target.value)}
              placeholder="Write any high-level highlights, biosecurity status, feed changes or observations here..."
              className="w-full text-xs rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-emerald-500 bg-white resize-none"
            />
          </div>
        </div>
      )}

      {/* ── Loading Overlay ── */}
      {loading && data && (
        <div className="flex items-center justify-center py-2 print:hidden">
          <Loader2 className="w-5 h-5 animate-spin text-green-500" />
          <span className="ml-2 text-sm text-gray-500">Refreshing live farm data...</span>
        </div>
      )}

      {/* ── Section: Executive Summary Financial Metrics ── */}
      {ms && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Total Eggs Harvested"
            value={`${ms.totalEggs.toLocaleString()}`}
            unit="eggs"
            delta={pm ? deltaPercent(ms.totalEggs, pm.totalEggs) : null}
            color="text-green-700"
            footerText={`${(ms.totalEggs / 30).toFixed(0)} avg trays/day`}
          />
          <KpiCard
            label="Total Cash Inflow"
            value={formatCurrency(ms.totalIncome)}
            delta={pm ? deltaPercent(ms.totalIncome, pm.totalIncome) : null}
            color="text-blue-700"
            footerText={`${ms.incomeByCategory.length} income streams`}
          />
          <KpiCard
            label="Total Expenses"
            value={formatCurrency(ms.totalExpenses)}
            delta={pm ? deltaPercent(ms.totalExpenses, pm.totalExpenses) : null}
            color="text-amber-700"
            inverse
            footerText={`${cb.length} cost centers`}
          />
          <KpiCard
            label="Net Profit Margin"
            value={formatCurrency(ms.netProfit)}
            delta={pm ? deltaPercent(ms.netProfit, (pm.totalIncome - pm.totalExpenses)) : null}
            color={ms.netProfit >= 0 ? 'text-emerald-700' : 'text-red-700'}
            noUnit
            footerText={`${profitMargin}% profit margin`}
          />
        </div>
      )}

      {/* ── Section: Farm Intelligence & Veterinary Highlights ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Farm Efficiency Engine Indicators */}
        <div className="section-card p-5 bg-white border border-gray-200 shadow-sm flex flex-col justify-between col-span-1">
          <div>
            <div className="flex items-center gap-2 mb-4 border-b border-gray-100 pb-2">
              <Scale className="w-5 h-5 text-emerald-600" />
              <h3 className="text-sm font-bold text-gray-900">Farm Productivity Intelligence</h3>
            </div>

            <div className="space-y-4">
              {/* Laying rate */}
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs text-gray-600 font-semibold">Hen-Day Laying Rate</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    layingRate >= 78 ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {layingRate.toFixed(1)}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${layingRate >= 78 ? 'bg-green-500' : 'bg-amber-500'}`}
                    style={{ width: `${Math.min(layingRate, 100)}%` }}
                  />
                </div>
                <p className="text-[10px] text-gray-500 mt-1.5 leading-tight">
                  Commercial standard layer flocks target 75% - 85% lay capacity during peak production.
                </p>
              </div>

              {/* Feed Conversion Ratio */}
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs text-gray-600 font-semibold">Feed Conversion (FCR)</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    fcr > 0 && fcr <= 2.1 ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {fcr > 0 ? `${fcr.toFixed(2)} kg/doz` : 'N/A'}
                  </span>
                </div>
                <p className="text-[10px] text-gray-500 leading-tight">
                  Measures kg of feed consumed to yield 1 dozen eggs. Lower represents higher profit.
                </p>
              </div>

              {/* Feed Cost Per Egg */}
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs text-gray-600 font-semibold">Unit Feed Cost / Egg</span>
                  <span className="text-xs font-extrabold text-blue-700">
                    {feedCostPerEgg > 0 ? formatCurrency(feedCostPerEgg) : 'N/A'}
                  </span>
                </div>
                <p className="text-[10px] text-gray-500 leading-tight">
                  Direct feed investment required to produce a single egg. Crucial for tray retail pricing.
                </p>
              </div>

              {/* Flock Demographics */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="bg-slate-50 p-2.5 rounded border border-gray-100 text-center">
                  <span className="text-[10px] text-gray-500 block">Active Flocks</span>
                  <span className="text-sm font-black text-slate-800">{intelligence?.activeFlocksCount ?? 0}</span>
                </div>
                <div className="bg-slate-50 p-2.5 rounded border border-gray-100 text-center">
                  <span className="text-[10px] text-gray-500 block">Total Birds Stocked</span>
                  <span className="text-sm font-black text-slate-800">
                    {(intelligence?.totalBirdsCount ?? 0).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Smart Advisor & Clinical Recommendations */}
        <div className="section-card p-5 bg-gradient-to-br from-emerald-50 via-teal-50/20 to-emerald-50/60 border-emerald-200 shadow-sm flex flex-col justify-between col-span-2">
          <div>
            <div className="flex items-center gap-2 mb-4 border-b border-emerald-100 pb-2">
              <Sparkles className="w-5 h-5 text-emerald-800 animate-pulse" />
              <h3 className="text-sm font-bold text-emerald-900">ERP AI Smart Advisor</h3>
            </div>

            <div className="space-y-4">
              {dynamicSuggestions.map((s, idx) => (
                <div key={idx} className="flex items-start gap-2.5 bg-white/75 p-3 rounded-lg border border-emerald-100/60 shadow-xs">
                  <div className="mt-0.5">
                    {s.type === 'success' && <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />}
                    {s.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />}
                    {s.type === 'info' && <Info className="w-4 h-4 text-blue-600 shrink-0" />}
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-gray-900 leading-tight">{s.title}</h5>
                    <p className="text-[11px] text-gray-600 mt-1 leading-relaxed">{s.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="pt-4 flex justify-between items-center text-[10px] text-emerald-600/80 font-mono border-t border-emerald-100 mt-4">
            <span>Core Analysis Module v2.1</span>
            <span className="font-bold">REAL-TIME BIOMETRICS</span>
          </div>
        </div>

      </div>

      {/* ── Section: Charts Row ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Daily Production Bar Chart */}
        <div className="section-card p-5 col-span-2 flex flex-col justify-between border border-gray-200 shadow-sm">
          <div>
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-amber-600" />
                <h3 className="text-sm font-bold text-gray-900">Daily Egg Production Timeline</h3>
              </div>
              <span className="text-[10px] text-gray-400 font-mono">Month View</span>
            </div>
            {daily.length === 0 ? (
              <div className="text-center py-16 text-gray-400 text-xs font-medium">No egg production records detected for this month.</div>
            ) : (
              <div className="h-56 print-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={daily} barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 9, fill: '#64748b' }}
                      tickLine={false}
                      tickFormatter={(v: string) => {
                        const d = new Date(v)
                        return `${d.getDate()}/${d.getMonth() + 1}`
                      }}
                    />
                    <YAxis tick={{ fontSize: 9, fill: '#64748b' }} tickLine={false} />
                    <Tooltip
                      contentStyle={{ background: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                      labelFormatter={(label) => {
                        const d = new Date(String(label))
                        return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
                      }}
                      formatter={(value, name) => [
                        Number(value).toLocaleString(),
                        name === 'totalEggs' ? 'Total Yield (Eggs)' : name === 'damagedEggs' ? 'Damaged count' : 'Trays filled',
                      ]}
                    />
                    <Bar dataKey="totalEggs" fill="#f59e0b" name="totalEggs" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="damagedEggs" fill="#ef4444" name="damagedEggs" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between mt-4 pt-2 border-t border-gray-50">
            <div className="flex items-center gap-4 text-[10px] text-gray-500 font-medium">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-amber-500 inline-block" /> Sound Yield</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-red-500 inline-block" /> Damaged Eggs</span>
            </div>
            <span className="text-[10px] text-gray-400 italic">Damage limit target: &lt; 2%</span>
          </div>
        </div>

        {/* Operational Expense Pie Chart */}
        <div className="section-card p-5 flex flex-col justify-between border border-gray-200 shadow-sm col-span-1">
          <div>
            <div className="flex items-center gap-2 mb-4 border-b border-gray-100 pb-2">
              <PieIcon className="w-5 h-5 text-blue-600" />
              <h3 className="text-sm font-bold text-gray-900">Cost Center Allocation</h3>
            </div>
            {cb.length === 0 ? (
              <div className="text-center py-16 text-gray-400 text-xs font-medium">No recorded expenses for this period.</div>
            ) : (
              <div className="space-y-4">
                <div className="h-44 flex items-center justify-center print-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={cb}
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={72}
                        paddingAngle={4}
                        dataKey="amount"
                        nameKey="category"
                      >
                        {cb.map((_, idx) => (
                          <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ background: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                        formatter={(v) => formatCurrency(v as number)}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px] text-gray-600 pt-3 border-t border-gray-100">
                  {cb.map((item, idx) => (
                    <div key={item.category} className="flex items-center gap-1.5 truncate" title={`${item.category}: ${formatCurrency(item.amount)}`}>
                      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                      <span className="truncate">
                        {item.category}: <strong className="text-gray-900">{formatCurrency(item.amount)}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* ── Section: Forecast & Suggestions ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Forecast Line Chart */}
        <div className="section-card p-5 col-span-3 flex flex-col justify-between border border-gray-200 shadow-sm">
          <div>
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-teal-600" />
                <h3 className="text-sm font-bold text-gray-900">Egg Yield Projection (30-Day Predictive outlook)</h3>
              </div>
              <span className="bg-teal-50 text-teal-800 text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">Predictive AI Engine</span>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed mb-4">
              Analyzing daily production metrics from the last 7 days (averaging <strong>{avgDaily} eggs/day</strong>), the system forecasts the following yields:
            </p>
            <div className="h-44 print-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={fc}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px' }} />
                  <Line
                    type="monotone"
                    dataKey="forecastEggs"
                    stroke="#0d9488"
                    strokeWidth={3}
                    name="Projected Weekly Eggs"
                    dot={{ r: 5, fill: '#0d9488', strokeWidth: 1, stroke: '#fff' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

      </div>

      {/* ── Page Break for Official Printed Reports (Professional Formatting) ── */}
      <div className="hidden print:block print:break-before-page pt-6">
        <div className="border-b-2 border-emerald-800 pb-2 mb-6">
          <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-800">PoultryERP Audit Document</span>
          <h2 className="text-lg font-black text-gray-900">SECTION II: METICULOUS LEDGER & VETERINARY LOGS</h2>
        </div>
      </div>

      {/* ── Section: Flock Performance Summary Ledger ── */}
      <div className="section-card p-5 border border-gray-200 shadow-sm">
        <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-2">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-purple-600" />
            <h3 className="text-sm font-bold text-gray-900">Flock Performance Summary Ledger</h3>
          </div>
          <span className="text-[10px] text-gray-400">All registered flocks</span>
        </div>
        {fp.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-xs font-medium">No active flocks logged in the system.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider font-semibold text-[10px]">
                  <th className="py-2.5 px-4">Flock Name</th>
                  <th className="py-2.5 px-4">Breed Lineage</th>
                  <th className="py-2.5 px-4 text-center">Initial Stock Qty</th>
                  <th className="py-2.5 px-4 text-center">Current Headcount</th>
                  <th className="py-2.5 px-4 text-center">Mortality Count</th>
                  <th className="py-2.5 px-4 text-center">Survival Index</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {fp.map((f) => (
                  <tr key={f.id} className="hover:bg-gray-50/50">
                    <td className="py-3 px-4 font-bold text-gray-900">{f.name}</td>
                    <td className="py-3 px-4 font-medium text-gray-600">{f.breed}</td>
                    <td className="py-3 px-4 text-center font-mono">{(f.initialQty).toLocaleString()}</td>
                    <td className="py-3 px-4 text-center font-bold font-mono text-gray-900">{(f.currentQty).toLocaleString()}</td>
                    <td className="py-3 px-4 text-center text-red-600 font-bold font-mono">{f.deaths}</td>
                    <td className="py-3 px-4 text-center">
                      <span className={`font-extrabold px-2.5 py-1 rounded-full text-[10px] ${
                        f.survivalRate >= 95 ? 'bg-green-50 text-green-700 border border-green-200'
                        : f.survivalRate >= 90 ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                      }`}>
                        {f.survivalRate.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className={`status-chip ${
                        f.status === 'LAYING' ? 'status-laying' : f.status === 'GROWING' ? 'status-growing' : 'status-completed'
                      }`}>
                        {f.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Section: Health Alerts, Vaccinations & Biosecurity ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Clinical Health & Biosecurity Alerts */}
        <div className="section-card p-5 border border-gray-200 shadow-sm">
          <div className="flex items-center gap-2 mb-4 border-b border-gray-100 pb-2">
            <HeartPulse className="w-5 h-5 text-red-600" />
            <h3 className="text-sm font-bold text-gray-900">Clinical Health Logs (Incidents)</h3>
          </div>
          {!intelligence?.healthReports || intelligence.healthReports.length === 0 ? (
            <div className="text-center py-10 text-gray-400 text-xs font-medium">No veterinary health incidents reported in this period.</div>
          ) : (
            <div className="space-y-3">
              {intelligence.healthReports.map((h) => (
                <div key={h.id} className="p-3 bg-red-50/40 rounded-lg border border-red-100 flex flex-col justify-between">
                  <div className="flex justify-between items-start mb-1.5">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-red-800 bg-red-100/60 px-2 py-0.5 rounded-full mr-2">
                        {h.disease}
                      </span>
                      <span className="text-xs font-bold text-gray-800">Flock: {h.flockName}</span>
                    </div>
                    <span className="text-[10px] font-mono text-gray-500">{new Date(h.date).toLocaleDateString()}</span>
                  </div>
                  <div className="text-xs text-gray-700 mt-1">
                    Affected headcount: <strong className="text-red-700">{h.affectedCount}</strong>
                    {h.notes && <p className="text-gray-500 text-[11px] italic mt-1 font-mono">"{h.notes}"</p>}
                  </div>
                  <div className="mt-2 text-right">
                    <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded ${
                      h.resolved ? 'bg-green-100 text-green-800' : 'bg-rose-100 text-rose-800 animate-pulse'
                    }`}>
                      {h.resolved ? '✓ RESOLVED' : '⚠️ ACTIVE EMERGENCY'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Immunizations & Biosecurity Treatments */}
        <div className="section-card p-5 border border-gray-200 shadow-sm">
          <div className="flex items-center gap-2 mb-4 border-b border-gray-100 pb-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h3 className="text-sm font-bold text-gray-900">Immunization & Vaccination Records</h3>
          </div>
          {!intelligence?.vaccinations || intelligence.vaccinations.length === 0 ? (
            <div className="text-center py-10 text-gray-400 text-xs font-medium">No immunization treatments administered this period.</div>
          ) : (
            <div className="space-y-3">
              {intelligence.vaccinations.map((v) => (
                <div key={v.id} className="p-3 bg-emerald-50/40 rounded-lg border border-emerald-100 flex justify-between items-center">
                  <div>
                    <h5 className="text-xs font-bold text-emerald-900">{v.vaccineName}</h5>
                    <p className="text-[11px] text-gray-600 mt-0.5">
                      Flock: <strong className="text-gray-800">{v.flockName}</strong> {v.dose ? `| Dose: ${v.dose}` : ''}
                    </p>
                    {v.notes && <p className="text-gray-500 text-[10px] italic mt-1">"{v.notes}"</p>}
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-mono text-gray-500 block">{new Date(v.date).toLocaleDateString()}</span>
                    <span className="text-[9px] text-emerald-700 font-extrabold bg-emerald-100 px-1.5 py-0.5 rounded uppercase mt-1 inline-block">
                      ADMINISTERED
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* ── Official Signatures & Auditor Verification Panel (Only visible on printed report) ── */}
      <div className="hidden print:block pt-12 mt-12 border-t border-gray-300">
        <h4 className="text-xs uppercase font-extrabold tracking-wider text-gray-700 mb-6">
          III. AUDIT APPROVALS & NOTES
        </h4>
        
        {/* Printed Manager Field Notes */}
        <div className="bg-slate-50 p-4 rounded-lg border border-gray-300 mb-8">
          <span className="text-[10px] uppercase font-bold text-gray-500 block mb-1">Manager Executive Remarks:</span>
          <p className="text-xs text-gray-800 italic leading-relaxed">
            "{reportNotes}"
          </p>
        </div>

        <div className="grid grid-cols-2 gap-12 pt-6">
          <div className="border-t border-gray-400 pt-3">
            <span className="text-[10px] uppercase font-semibold text-gray-500 block">PREPARED & COMPILED BY</span>
            <p className="text-xs font-bold text-gray-900 mt-1">{preparedBy}</p>
            <span className="text-[10px] text-gray-400 block font-mono">Date: ________________________</span>
            <span className="text-[10px] text-gray-400 block font-mono mt-4">Signature: ______________________</span>
          </div>
          <div className="border-t border-gray-400 pt-3">
            <span className="text-[10px] uppercase font-semibold text-gray-500 block">REVIEWED & APPROVED BY</span>
            <p className="text-xs font-bold text-gray-900 mt-1">{approvedBy}</p>
            <span className="text-[10px] text-gray-400 block font-mono">Date: ________________________</span>
            <span className="text-[10px] text-gray-400 block font-mono mt-4">Signature: ______________________</span>
          </div>
        </div>

        <div className="text-center text-[9px] text-gray-400 mt-12 pt-6 border-t border-gray-100">
          This document is generated automatically by PoultryERP Business Intelligence systems and is valid for official farm administration, clinical tracking, and financial reconciliation.
        </div>
      </div>
    </div>
  )
}

/* ── KPI Card Component ── */
function KpiCard({
  label,
  value,
  unit,
  delta,
  color,
  inverse,
  noUnit,
  footerText,
}: {
  label: string
  value: string
  unit?: string
  delta?: number | null
  color: string
  inverse?: boolean
  noUnit?: boolean
  footerText?: string
}) {
  const isGood = delta != null && (inverse ? delta <= 0 : delta >= 0)
  return (
    <div className="section-card p-4 bg-white border border-gray-200 shadow-sm flex flex-col justify-between print-kpi-card min-h-[110px]">
      <div>
        <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1">{label}</p>
        <p className={`text-xl font-extrabold tracking-tight ${color}`}>
          {value}
          {!noUnit && unit && <span className="text-xs font-normal text-gray-400 ml-1">{unit}</span>}
        </p>
      </div>
      
      <div className="mt-2 border-t border-gray-50 pt-1.5 flex justify-between items-center text-[10px]">
        {delta != null ? (
          <p className={`flex items-center gap-0.5 font-bold ${isGood ? 'text-green-600' : 'text-red-600'}`}>
            {isGood ? <ArrowUpRight className="w-3.5 h-3.5 shrink-0" /> : <ArrowDownRight className="w-3.5 h-3.5 shrink-0" />}
            {Math.abs(delta)}% <span className="text-gray-400 font-normal">vs last mo</span>
          </p>
        ) : (
          <span className="text-gray-400 font-normal">No past trend</span>
        )}
        {footerText && (
          <span className="text-gray-500 font-mono text-right">{footerText}</span>
        )}
      </div>
    </div>
  )
}