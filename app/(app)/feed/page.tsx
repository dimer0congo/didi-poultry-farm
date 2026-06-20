'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  Wheat,
  DollarSign,
  TrendingUp,
  Search,
  Loader2,
  Calendar,
  Layers,
  Scale,
  RefreshCw,
  Sliders,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { formatDate, formatCurrency } from '@/lib/utils'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts'

interface FeedType {
  id: string
  name: string
  unit: string
  costPerUnit: number
  supplier: string | null
}

interface FeedLog {
  id: string
  flockId: string
  feedTypeId: string
  date: string
  quantity: number
  totalCost: number
  flock: {
    name: string
    currentQuantity: number
  }
  feedType: {
    name: string
    unit: string
  }
}

interface Flock {
  id: string
  name: string
  currentQuantity: number
}

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899']

export default function FeedPage() {
  const [logs, setLogs] = useState<FeedLog[]>([])
  const [feedTypes, setFeedTypes] = useState<FeedType[]>([])
  const [flocks, setFlocks] = useState<Flock[]>([])
  const [loading, setLoading] = useState(true)

  // Modals
  const [showLogModal, setShowLogModal] = useState(false)
  const [showTypeModal, setShowTypeModal] = useState(false)
  const [showRestockModal, setShowRestockModal] = useState(false)

  // Restock form state
  const [restockFeedTypeId, setRestockFeedTypeId] = useState('')
  const [restockQty, setRestockQty] = useState('')
  const [restockCost, setRestockCost] = useState('')
  const [restockDate, setRestockDate] = useState(new Date().toISOString().split('T')[0])
  const [restockNote, setRestockNote] = useState('')
  const [submittingRestock, setSubmittingRestock] = useState(false)

  // Filters
  const [selectedFlock, setSelectedFlock] = useState('')

  // Log Form State
  const [formFlockId, setFormFlockId] = useState('')
  const [formFeedTypeId, setFormFeedTypeId] = useState('')
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0])
  const [formQty, setFormQty] = useState('')
  const [formCost, setFormCost] = useState('')
  const [submittingLog, setSubmittingLog] = useState(false)

  // Type Form State
  const [formTypeName, setFormTypeName] = useState('')
  const [formTypeUnit, setFormTypeUnit] = useState('kg')
  const [formTypeCost, setFormTypeCost] = useState('')
  const [formTypeSupplier, setFormTypeSupplier] = useState('')
  const [submittingType, setSubmittingType] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      let url = '/api/feed'
      if (selectedFlock) url += `?flockId=${selectedFlock}`
      const res = await fetch(url)
      const data = await res.json()
      if (res.ok) {
        setLogs(data.feedLogs)
        setFeedTypes(data.feedTypes)
      } else {
        toast.error(data.error || 'Failed to load feed data')
      }
    } catch {
      toast.error('Connection error')
    } finally {
      setLoading(false)
    }
  }

  const fetchFlocks = async () => {
    try {
      const res = await fetch('/api/flocks')
      const data = await res.json()
      if (res.ok) {
        setFlocks(data.filter((f: any) => f.status !== 'COMPLETED' && f.status !== 'SOLD'))
      }
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    fetchFlocks()
  }, [])

  useEffect(() => {
    fetchData()
  }, [selectedFlock])

  // Auto-calculate total cost from quantity and selected feed type unit cost
  useEffect(() => {
    if (formFeedTypeId && formQty) {
      const type = feedTypes.find((t) => t.id === formFeedTypeId)
      if (type) {
        const calculated = parseFloat(formQty) * type.costPerUnit
        setFormCost(calculated.toFixed(2))
      }
    }
  }, [formFeedTypeId, formQty, feedTypes])

  // Auto-calculate restock cost from qty and feed type cost
  useEffect(() => {
    if (restockFeedTypeId && restockQty) {
      const type = feedTypes.find((t) => t.id === restockFeedTypeId)
      if (type) {
        setRestockCost((parseFloat(restockQty) * type.costPerUnit).toFixed(2))
      }
    }
  }, [restockFeedTypeId, restockQty, feedTypes])

  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formFlockId || !formFeedTypeId || !formDate || !formQty) {
      toast.error('Required fields are missing')
      return
    }

    setSubmittingLog(true)
    try {
      const payloadFlockIds = formFlockId === 'ALL'
        ? flocks.map((f) => f.id)
        : [formFlockId]

      const res = await fetch('/api/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flockIds: payloadFlockIds,
          feedTypeId: formFeedTypeId,
          date: formDate,
          quantity: formQty,
          totalCost: formCost || 0,
        }),
      })

      const data = await res.json()
      if (res.ok) {
        toast.success('Feed consumption logged successfully')
        setShowLogModal(false)
        setFormQty('')
        setFormCost('')
        fetchData()
      } else {
        toast.error(data.error || 'Failed to save log')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSubmittingLog(false)
    }
  }

  const handleTypeSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formTypeName) {
      toast.error('Feed type name is required')
      return
    }

    setSubmittingType(true)
    try {
      const res = await fetch('/api/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_feed_type',
          name: formTypeName,
          unit: formTypeUnit,
          costPerUnit: formTypeCost || 0,
          supplier: formTypeSupplier || null,
        }),
      })

      const data = await res.json()
      if (res.ok) {
        toast.success('Feed type registered successfully')
        setShowTypeModal(false)
        setFormTypeName('')
        setFormTypeCost('')
        setFormTypeSupplier('')
        fetchData()
      } else {
        toast.error(data.error || 'Failed to register feed type')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSubmittingType(false)
    }
  }

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!restockFeedTypeId || !restockQty) {
      toast.error('Feed type and quantity are required')
      return
    }
    setSubmittingRestock(true)
    try {
      const res = await fetch('/api/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'restock_feed',
          feedTypeId: restockFeedTypeId,
          quantity: restockQty,
          totalCost: restockCost,
          date: restockDate,
          note: restockNote,
        }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success('Feed inventory restocked & expense logged')
        setShowRestockModal(false)
        setRestockQty('')
        setRestockCost('')
        setRestockNote('')
        fetchData()
      } else {
        toast.error(data.error || 'Failed to restock feed')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSubmittingRestock(false)
    }
  }

  // Calculate statistics
  const totalQty = logs.reduce((sum, l) => sum + l.quantity, 0)
  const totalCost = logs.reduce((sum, l) => sum + l.totalCost, 0)

  // Feed efficiency suggestion & Feed per Bird Ratio
  // We assume logs are daily. We can estimate g/bird/day for logs that include flock current quantity
  const avgFeedPerBirdRatio = logs.length
    ? (
        logs.reduce((sum, l) => {
          const birds = l.flock.currentQuantity || 1
          // Convert kg to grams, divide by bird count
          const gPerBird = (l.quantity * 1000) / birds
          return sum + gPerBird
        }, 0) / logs.length
      ).toFixed(0) + ' g'
    : '0 g'

  // Cost per flock analysis
  const costPerFlockMap: Record<string, number> = {}
  logs.forEach((l) => {
    costPerFlockMap[l.flock.name] = (costPerFlockMap[l.flock.name] || 0) + l.totalCost
  })
  const costPerFlockData = Object.entries(costPerFlockMap).map(([name, cost]) => ({
    name,
    cost,
  }))

  // Consumption by feed type (pie chart)
  const feedTypeMap: Record<string, number> = {}
  logs.forEach((l) => {
    feedTypeMap[l.feedType.name] = (feedTypeMap[l.feedType.name] || 0) + l.quantity
  })
  const feedTypeChartData = Object.entries(feedTypeMap).map(([name, value]) => ({
    name,
    value,
  }))

  return (
    <div className="space-y-6">
      {/* Top action row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">Track flock feed usage, costs, and calculate feeding efficiency.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowTypeModal(true)}
            className="px-4 py-2 border border-gray-200 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors"
          >
            Register Feed Type
          </button>
          <button
            onClick={() => {
              if (feedTypes.length === 0) {
                toast.error('Please register a feed type first')
                return
              }
              if (!restockFeedTypeId && feedTypes.length > 0) setRestockFeedTypeId(feedTypes[0].id)
              setShowRestockModal(true)
            }}
            className="px-4 py-2 border border-green-200 text-green-700 text-sm font-semibold rounded-xl hover:bg-green-50 transition-colors flex items-center gap-1.5"
          >
            <Layers className="w-4 h-4" />
            Restock Feed
          </button>
          <button
            onClick={() => {
              if (flocks.length === 0) {
                toast.error('Please create a flock first')
                return
              }
              if (feedTypes.length === 0) {
                toast.error('Please register a feed type first')
                return
              }
              if (!formFlockId && flocks.length > 0) {
                setFormFlockId(flocks.length > 1 ? 'ALL' : flocks[0].id)
              }
              if (!formFeedTypeId && feedTypes.length > 0) setFormFeedTypeId(feedTypes[0].id)
              setShowLogModal(true)
            }}
            className="btn-primary"
          >
            <Plus className="w-4 h-4 mr-2" />
            Log Feeding
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <Wheat className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{totalQty.toLocaleString()} kg</p>
              <p className="text-xs text-gray-500">Total Feed Consumed</p>
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalCost)}</p>
              <p className="text-xs text-gray-500">Total Feed Cost</p>
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
              <Scale className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{avgFeedPerBirdRatio}</p>
              <p className="text-xs text-gray-500">Avg Intake (per bird/day)</p>
            </div>
          </div>
        </div>

        <div className="kpi-card bg-emerald-50/20 border-emerald-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <p className="text-xs text-emerald-800 font-semibold">Feed Efficiency Tip</p>
              <p className="text-[11px] text-emerald-700 mt-0.5 leading-tight">
                {parseInt(avgFeedPerBirdRatio) > 130
                  ? 'Overfeeding risk. Layer target is ~110-120g/day.'
                  : 'Feed intake is within normal recommended targets.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter panel */}
      <div className="section-card p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <span className="text-sm text-gray-500 font-medium">Filter by Flock:</span>
          <select
            value={selectedFlock}
            onChange={(e) => setSelectedFlock(e.target.value)}
            className="input-field py-1.5 px-3 text-sm w-48"
          >
            <option value="">All Flocks</option>
            {flocks.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={fetchData}
          className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors flex items-center justify-center gap-1 text-sm font-medium"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Sync</span>
        </button>
      </div>

      {/* Charts */}
      {logs.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Feed Cost per Flock */}
          <div className="section-card p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-4 font-mono uppercase tracking-wider text-gray-500">
              Total Feed Cost by Flock
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={costPerFlockData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => [`$${value}`, 'Cost']} />
                  <Bar dataKey="cost" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Consumption by feed type */}
          <div className="section-card p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-4 font-mono uppercase tracking-wider text-gray-500">
              Consumption by Feed Type (kg)
            </h3>
            <div className="h-64 flex items-center justify-center">
              <div className="w-full h-full max-w-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={feedTypeChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {feedTypeChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => `${v} kg`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-col gap-2 pl-4 text-xs">
                {feedTypeChartData.map((d, i) => (
                  <div key={d.name} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                    <span className="text-gray-600 font-medium">
                      {d.name}: {d.value} kg
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Table */}
      <div className="section-card overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-500">
            <Loader2 className="w-8 h-8 animate-spin text-green-600 mb-2" />
            <span>Loading feed consumption logs...</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <Wheat className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-base font-medium">No feed logs found</p>
            <p className="text-xs text-gray-400 mt-1">Add feed types and record daily consumption logs.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="py-4 px-6">Date</th>
                  <th className="py-4 px-6">Flock Name</th>
                  <th className="py-4 px-6">Feed Type</th>
                  <th className="py-4 px-6">Quantity Consumed</th>
                  <th className="py-4 px-6">Total Cost</th>
                  <th className="py-4 px-6">Feed ratio (per bird)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                {logs.map((log) => {
                  const birdCount = log.flock.currentQuantity || 1
                  const ratio = ((log.quantity * 1000) / birdCount).toFixed(0)
                  return (
                    <tr key={log.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3.5 px-6 font-medium text-gray-900">{formatDate(log.date)}</td>
                      <td className="py-3.5 px-6">{log.flock.name}</td>
                      <td className="py-3.5 px-6 font-medium">{log.feedType.name}</td>
                      <td className="py-3.5 px-6 font-semibold">
                        {log.quantity} {log.feedType.unit}
                      </td>
                      <td className="py-3.5 px-6 text-gray-900 font-semibold">{formatCurrency(log.totalCost)}</td>
                      <td className="py-3.5 px-6 font-mono text-xs text-gray-500">{ratio} g/bird</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Log Feed Consumption Modal */}
      <AnimatePresence>
        {showLogModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-gray-100"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-stone-50">
                <h3 className="font-bold text-gray-900 flex items-center gap-2 text-base">
                  <Wheat className="w-5 h-5 text-green-600" />
                  Log Feed Consumption
                </h3>
                <button
                  onClick={() => setShowLogModal(false)}
                  className="text-gray-400 hover:text-gray-600 text-xl font-medium"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleLogSubmit} className="p-6 space-y-4">
                <div>
                  <label className="label">Select Flock</label>
                  <select
                    value={formFlockId}
                    onChange={(e) => setFormFlockId(e.target.value)}
                    className="input-field"
                    required
                  >
                    {flocks.length > 1 && <option value="ALL">All Flocks</option>}
                    {flocks.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.currentQuantity} birds)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Select Feed Type</label>
                  <select
                    value={formFeedTypeId}
                    onChange={(e) => setFormFeedTypeId(e.target.value)}
                    className="input-field"
                    required
                  >
                    {feedTypes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} (Unit cost: ${t.costPerUnit}/{t.unit})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Quantity Consumed</label>
                    <input
                      type="number"
                      step="any"
                      value={formQty}
                      onChange={(e) => setFormQty(e.target.value)}
                      placeholder="e.g. 50"
                      className="input-field"
                      min="0.1"
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Total Cost ($)</label>
                    <input
                      type="number"
                      step="any"
                      value={formCost}
                      onChange={(e) => setFormCost(e.target.value)}
                      placeholder="Auto-calculated"
                      className="input-field font-semibold"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Feeding Date</label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="input-field"
                    required
                  />
                </div>

                <div className="bg-amber-50/50 rounded-xl p-3 text-xs text-amber-800 space-y-1">
                  <p>
                    ⚠️ <strong>Stock update:</strong> This action will auto-deduct the quantity from the Feed Stock in
                    Inventory, and automatically log a Feed Expense in Finance.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowLogModal(false)}
                    className="px-4 py-2 border border-gray-200 text-gray-700 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submittingLog} className="btn-primary py-2 px-5">
                    {submittingLog ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Log Feeding'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Register Feed Type Modal */}
      <AnimatePresence>
        {showTypeModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-gray-100"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-stone-50">
                <h3 className="font-bold text-gray-900 flex items-center gap-2 text-base">
                  <Sliders className="w-5 h-5 text-blue-600" />
                  Register Feed Type
                </h3>
                <button
                  onClick={() => setShowTypeModal(false)}
                  className="text-gray-400 hover:text-gray-600 text-xl font-medium"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleTypeSubmit} className="p-6 space-y-4">
                <div>
                  <label className="label">Feed Type Name</label>
                  <input
                    type="text"
                    value={formTypeName}
                    onChange={(e) => setFormTypeName(e.target.value)}
                    placeholder="e.g. Starter Feed, Layer Mash"
                    className="input-field"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Unit of Measure</label>
                    <select
                      value={formTypeUnit}
                      onChange={(e) => setFormTypeUnit(e.target.value)}
                      className="input-field"
                      required
                    >
                      <option value="kg">kg</option>
                      <option value="bags">bags</option>
                      <option value="tonnes">tonnes</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Cost Per Unit ($)</label>
                    <input
                      type="number"
                      step="any"
                      value={formTypeCost}
                      onChange={(e) => setFormTypeCost(e.target.value)}
                      placeholder="e.g. 0.85"
                      className="input-field"
                      min="0"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Supplier / Manufacturer</label>
                  <input
                    type="text"
                    value={formTypeSupplier}
                    onChange={(e) => setFormTypeSupplier(e.target.value)}
                    placeholder="e.g. Cargill Farming Co."
                    className="input-field"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowTypeModal(false)}
                    className="px-4 py-2 border border-gray-200 text-gray-700 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submittingType} className="btn-primary py-2 px-5">
                    {submittingType ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Register'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Restock Feed Modal */}
      <AnimatePresence>
        {showRestockModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-gray-100"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-green-50">
                <h3 className="font-bold text-gray-900 flex items-center gap-2 text-base">
                  <Layers className="w-5 h-5 text-green-600" />
                  Restock Feed Inventory
                </h3>
                <button
                  onClick={() => setShowRestockModal(false)}
                  className="text-gray-400 hover:text-gray-600 text-xl font-medium"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleRestockSubmit} className="p-6 space-y-4">
                <div>
                  <label className="label">Select Feed Type</label>
                  <select
                    value={restockFeedTypeId}
                    onChange={(e) => setRestockFeedTypeId(e.target.value)}
                    className="input-field"
                    required
                  >
                    {feedTypes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.unit} @ ${t.costPerUnit}/{t.unit})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Quantity Purchased</label>
                    <input
                      type="number"
                      step="any"
                      min="0.1"
                      value={restockQty}
                      onChange={(e) => setRestockQty(e.target.value)}
                      placeholder="e.g. 500"
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Total Cost ($)</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={restockCost}
                      onChange={(e) => setRestockCost(e.target.value)}
                      placeholder="Auto-calculated"
                      className="input-field font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Purchase Date</label>
                  <input
                    type="date"
                    value={restockDate}
                    onChange={(e) => setRestockDate(e.target.value)}
                    className="input-field"
                    required
                  />
                </div>

                <div>
                  <label className="label">Note (optional)</label>
                  <input
                    type="text"
                    value={restockNote}
                    onChange={(e) => setRestockNote(e.target.value)}
                    placeholder="e.g. Purchased from Cargill batch #123"
                    className="input-field"
                  />
                </div>

                <div className="bg-green-50/50 rounded-xl p-3 text-xs text-green-800 space-y-1">
                  <p>✅ <strong>Inventory update:</strong> This will add to the Feed Stock in Inventory and auto-log a FEED purchase expense in Finance.</p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowRestockModal(false)}
                    className="px-4 py-2 border border-gray-200 text-gray-700 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submittingRestock} className="btn-primary py-2 px-5">
                    {submittingRestock ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Restock'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
