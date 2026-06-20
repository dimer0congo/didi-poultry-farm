'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  Egg,
  Search,
  Loader2,
  Calendar,
  Layers,
  Percent,
  Trash2,
  Filter,
  RefreshCw,
} from 'lucide-react'
import { toast } from 'sonner'
import { formatDate, calcProductionRate, calcTrays } from '@/lib/utils'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from 'recharts'

interface EggLog {
  id: string
  flockId: string
  date: string
  totalEggs: number
  damagedEggs: number
  trays: number
  flock: {
    name: string
    currentQuantity: number
  }
}

interface Flock {
  id: string
  name: string
  currentQuantity: number
  status: string
  arrivalDate: string
  ageAtArrivalDays: number
  layingAgeRequirementDays: number
}

export default function EggsPage() {
  const [logs, setLogs] = useState<EggLog[]>([])
  const [flocks, setFlocks] = useState<Flock[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  // Filters
  const [selectedFlock, setSelectedFlock] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  // Form State
  const [formFlockId, setFormFlockId] = useState('')
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0])
  const [formTotal, setFormTotal] = useState('')
  const [formDamaged, setFormDamaged] = useState('0')
  const [submitting, setSubmitting] = useState(false)

  const fetchLogs = async () => {
    setLoading(true)
    try {
      let url = '/api/eggs'
      const params = new URLSearchParams()
      if (selectedFlock) params.append('flockId', selectedFlock)
      if (startDate) params.append('startDate', startDate)
      if (endDate) params.append('endDate', endDate)
      if (params.toString()) url += `?${params.toString()}`

      const res = await fetch(url)
      const data = await res.json()
      if (res.ok) {
        setLogs(data)
      } else {
        toast.error(data.error || 'Failed to load logs')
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
        const eligible = data.filter((f: Flock) => {
          if (f.status === 'LAYING') return true
          if (f.status === 'GROWING') {
            const prodDate = new Date()
            const arrivalDate = new Date(f.arrivalDate)
            const daysSinceArrival = Math.floor((prodDate.getTime() - arrivalDate.getTime()) / (1000 * 60 * 60 * 24))
            const currentAgeDays = (f.ageAtArrivalDays || 0) + daysSinceArrival
            return currentAgeDays >= (f.layingAgeRequirementDays || 126)
          }
          return false
        })
        setFlocks(eligible)
      }
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    fetchFlocks()
  }, [])

  useEffect(() => {
    fetchLogs()
  }, [selectedFlock, startDate, endDate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formFlockId || !formDate || !formTotal) {
      toast.error('All fields are required')
      return
    }

    setSubmitting(true)
    try {
      const payloadFlockIds = formFlockId === 'ALL'
        ? flocks.map((f) => f.id)
        : [formFlockId]

      const res = await fetch('/api/eggs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flockIds: payloadFlockIds,
          date: formDate,
          totalEggs: formTotal,
          damagedEggs: formDamaged,
        }),
      })

      const data = await res.json()
      if (res.ok) {
        toast.success('Production log recorded successfully')
        setShowModal(false)
        setFormTotal('')
        setFormDamaged('0')
        fetchLogs()
      } else {
        toast.error(data.error || 'Failed to save record')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSubmitting(false)
    }
  }

  // Calculate quick stats
  const totalProduced = logs.reduce((sum, log) => sum + log.totalEggs, 0)
  const totalDamaged = logs.reduce((sum, log) => sum + log.damagedEggs, 0)
  const totalTrays = logs.reduce((sum, log) => sum + log.trays, 0)
  const avgProductionRate = logs.length
    ? (
        logs.reduce((sum, log) => {
          const birds = log.flock.currentQuantity || 1
          return sum + (log.totalEggs / birds) * 100
        }, 0) / logs.length
      ).toFixed(1) + '%'
    : '0%'

  // Prepare chart data (Chronological)
  const chartData = [...logs]
    .reverse()
    .slice(-15) // last 15 records
    .map((log) => ({
      date: new Date(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      total: log.totalEggs,
      good: log.totalEggs - log.damagedEggs,
      damaged: log.damagedEggs,
      rate: parseFloat(((log.totalEggs / (log.flock.currentQuantity || 1)) * 100).toFixed(1)),
    }))

  return (
    <div className="space-y-6">
      {/* Top action row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">Record and analyze daily egg laying statistics.</p>
        </div>
        <button
          onClick={() => {
            if (flocks.length === 0) {
              toast.error('Create a growing/laying flock first!')
              return
            }
            if (!formFlockId && flocks.length > 0) {
              setFormFlockId(flocks.length > 1 ? 'ALL' : flocks[0].id)
            }
            setShowModal(true)
          }}
          className="btn-primary self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 mr-2" />
          Log Production
        </button>
      </div>

      {/* Quick KPI stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
              <Egg className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{totalProduced.toLocaleString()}</p>
              <p className="text-xs text-gray-500">Total Eggs Logged</p>
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
              <span className="text-red-600 text-sm font-bold">☠</span>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{totalDamaged.toLocaleString()}</p>
              <p className="text-xs text-gray-500">Damaged Eggs</p>
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <Layers className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{totalTrays.toFixed(1)}</p>
              <p className="text-xs text-gray-500">Total Trays (30 / tray)</p>
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
              <Percent className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{avgProductionRate}</p>
              <p className="text-xs text-gray-500">Average Production Rate</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters row */}
      <div className="section-card p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Filter className="w-4 h-4 text-gray-400" />
            <span>Filters:</span>
          </div>

          <select
            value={selectedFlock}
            onChange={(e) => setSelectedFlock(e.target.value)}
            className="input-field py-1.5 px-3 text-sm w-44"
          >
            <option value="">All Flocks</option>
            {flocks.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-field py-1.5 px-2 text-sm w-36"
              placeholder="Start Date"
            />
            <span className="text-gray-400 text-sm">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input-field py-1.5 px-2 text-sm w-36"
              placeholder="End Date"
            />
          </div>

          {(selectedFlock || startDate || endDate) && (
            <button
              onClick={() => {
                setSelectedFlock('')
                setStartDate('')
                setEndDate('')
              }}
              className="text-xs text-red-600 hover:text-red-700 font-medium px-2 py-1 bg-red-50 rounded-lg"
            >
              Clear
            </button>
          )}
        </div>

        <button
          onClick={fetchLogs}
          className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors flex items-center justify-center gap-1 text-sm font-medium self-end md:self-auto"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Sync</span>
        </button>
      </div>

      {/* Analytics row */}
      {logs.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="section-card p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Production Trend (Total vs Damaged)</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="good" fill="#10b981" name="Good Eggs" stackId="a" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="damaged" fill="#ef4444" name="Damaged Eggs" stackId="a" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="section-card p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Laying Rate Trend (%)</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Line
                    type="monotone"
                    dataKey="rate"
                    stroke="#f59e0b"
                    strokeWidth={2.5}
                    name="Laying Rate"
                    dot={{ r: 4, fill: '#f59e0b' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Data card */}
      <div className="section-card overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-500">
            <Loader2 className="w-8 h-8 animate-spin text-green-600 mb-2" />
            <span>Loading egg production logs...</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <Egg className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-base font-medium">No egg logs found</p>
            <p className="text-xs text-gray-400 mt-1">Try relaxing filters or add a new production log.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="py-4 px-6">Date</th>
                  <th className="py-4 px-6">Flock</th>
                  <th className="py-4 px-6">Total Eggs</th>
                  <th className="py-4 px-6">Damaged Eggs</th>
                  <th className="py-4 px-6">Trays</th>
                  <th className="py-4 px-6">Laying Rate %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-gray-900">{formatDate(log.date)}</td>
                    <td className="py-3.5 px-6">{log.flock.name}</td>
                    <td className="py-3.5 px-6 font-semibold">{log.totalEggs.toLocaleString()}</td>
                    <td className="py-3.5 px-6 text-red-600 font-medium">
                      {log.damagedEggs > 0 ? `-${log.damagedEggs}` : '0'}
                    </td>
                    <td className="py-3.5 px-6">{log.trays.toFixed(1)}</td>
                    <td className="py-3.5 px-6 font-semibold text-emerald-600">
                      {calcProductionRate(log.totalEggs, log.flock.currentQuantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Dialog */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-gray-100"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-stone-50">
                <h3 className="font-bold text-gray-900 flex items-center gap-2 text-base">
                  <Egg className="w-5 h-5 text-green-600" />
                  Log Daily Production
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-400 hover:text-gray-600 text-xl font-medium"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="label">Select Flock</label>
                  <select
                    value={formFlockId}
                    onChange={(e) => setFormFlockId(e.target.value)}
                    className="input-field"
                    required
                  >
                    {flocks.length > 1 && <option value="ALL">All Laying Flocks</option>}
                    {flocks.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.currentQuantity} birds)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Production Date</label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="input-field"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Total Eggs Collected</label>
                    <input
                      type="number"
                      value={formTotal}
                      onChange={(e) => setFormTotal(e.target.value)}
                      placeholder="e.g. 350"
                      className="input-field"
                      min="0"
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Damaged Eggs</label>
                    <input
                      type="number"
                      value={formDamaged}
                      onChange={(e) => setFormDamaged(e.target.value)}
                      placeholder="e.g. 5"
                      className="input-field"
                      min="0"
                      required
                    />
                  </div>
                </div>

                <div className="bg-green-50/50 rounded-xl p-3 text-xs text-green-800 space-y-1">
                  <p>
                    💡 <strong>Calculation engine:</strong> 1 tray = 30 eggs.
                  </p>
                  <p>
                    📦 Net production will automatically increase the Egg Stock in Inventory.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 border border-gray-200 text-gray-700 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="btn-primary py-2 px-5">
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Log'}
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
