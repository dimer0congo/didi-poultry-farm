'use client'

import { useEffect, useState } from 'react'
import { Wheat, DollarSign, TrendingUp, TrendingDown, Plus, RefreshCw, Loader2, BarChart3, Activity, PackagePlus } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import FeedTabs from '@/components/feed/FeedTabs'
import LogFeedModal from '@/components/feed/LogFeedModal'
import RestockModal from '@/components/feed/RestockModal'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'

export default function FeedOverviewPage() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showLogModal, setShowLogModal] = useState(false)
  const [showRestockModal, setShowRestockModal] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/feed')
      const result = await res.json()
      setData(result)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const totalQty = data?.feedLogs?.reduce((sum: number, l: any) => sum + l.quantity, 0) || 0
  const totalCost = data?.feedLogs?.reduce((sum: number, l: any) => sum + l.totalCost, 0) || 0
  const avgCostPerKg = totalQty > 0 ? totalCost / totalQty : 0
  const totalTypes = data?.feedTypes?.length || 0

  const chartData = (() => {
    if (!data?.feedLogs?.length) return []
    const map: Record<string, { date: string; quantity: number; cost: number }> = {}
    data.feedLogs.forEach((l: any) => {
      const d = new Date(l.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
      if (!map[d]) map[d] = { date: d, quantity: 0, cost: 0 }
      map[d].quantity += l.quantity
      map[d].cost += l.totalCost
    })
    return Object.values(map).slice(-14)
  })()

  return (
    <div className="space-y-6 page-enter">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Feed Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Track consumption, inventory and feed efficiency</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchData} className="btn-secondary gap-1.5" disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button onClick={() => setShowRestockModal(true)} className="btn-secondary gap-1.5">
            <PackagePlus className="w-4 h-4" />
            Restock
          </button>
          <button onClick={() => setShowLogModal(true)} className="btn-primary gap-1.5">
            <Plus className="w-4 h-4" />
            Log Feed
          </button>
        </div>
      </div>

      <FeedTabs />

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-green-500" />
          <span className="text-sm font-medium">Loading feed data…</span>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="kpi-card">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Consumed</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{totalQty.toLocaleString()} <span className="text-base font-medium text-gray-500">kg</span></p>
                  <p className="text-xs text-gray-400 mt-1">Across all flocks</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                  <Wheat className="w-5 h-5 text-blue-500" />
                </div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Feed Cost</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(totalCost)}</p>
                  <p className="text-xs text-gray-400 mt-1">All time expenditure</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center shrink-0">
                  <DollarSign className="w-5 h-5 text-green-600" />
                </div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Avg Cost / kg</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(avgCostPerKg)}</p>
                  <p className="text-xs text-gray-400 mt-1">Feed cost efficiency</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                  <Activity className="w-5 h-5 text-amber-500" />
                </div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Feed Types</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{totalTypes}</p>
                  <p className="text-xs text-gray-400 mt-1">Registered formulas</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
                  <BarChart3 className="w-5 h-5 text-purple-500" />
                </div>
              </div>
            </div>
          </div>

          {/* Charts */}
          {chartData.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="section-card p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-sm font-semibold text-gray-800">Feed Consumption Trend</h2>
                    <p className="text-xs text-gray-400 mt-0.5">Daily kg consumed (last 14 days)</p>
                  </div>
                  <TrendingUp className="w-4 h-4 text-green-500" />
                </div>
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={chartData} margin={{ top: 4, right: 0, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="qtyGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 12 }} formatter={(v: any) => [`${(v || 0).toLocaleString()} kg`, 'Consumed']} />
                    <Area type="monotone" dataKey="quantity" stroke="#22c55e" strokeWidth={2} fill="url(#qtyGrad)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="section-card p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-sm font-semibold text-gray-800">Daily Feed Cost</h2>
                    <p className="text-xs text-gray-400 mt-0.5">Cost breakdown per day</p>
                  </div>
                  <TrendingDown className="w-4 h-4 text-amber-500" />
                </div>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={chartData} margin={{ top: 4, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 12 }} formatter={(v: any) => [formatCurrency(v || 0), 'Cost']} />
                    <Bar dataKey="cost" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Insight Banner */}
          <div className="section-card p-4 bg-emerald-50/60 border-emerald-100">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
                <Wheat className="w-4 h-4 text-emerald-700" />
              </div>
              <div>
                <p className="text-sm font-semibold text-emerald-800">Feed Efficiency Insight</p>
                <p className="text-xs text-emerald-700 mt-0.5 leading-relaxed">
                  Use <strong>Log Feed</strong> to record daily consumption, <strong>Restock</strong> to add feed to inventory, and the <strong>Inventory</strong> tab to monitor stock levels.
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      <LogFeedModal open={showLogModal} onClose={() => setShowLogModal(false)} onSuccess={fetchData} />
      <RestockModal open={showRestockModal} onClose={() => setShowRestockModal(false)} onSuccess={fetchData} />
    </div>
  )
}
