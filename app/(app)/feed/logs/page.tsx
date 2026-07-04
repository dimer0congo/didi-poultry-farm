'use client'

import { useEffect, useState } from 'react'
import { Plus, Loader2, Search, RefreshCw, Wheat, DollarSign, Calendar, Filter, ChevronDown, PackagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { formatDate, formatCurrency } from '@/lib/utils'
import FeedTabs from '@/components/feed/FeedTabs'
import LogFeedModal from '@/components/feed/LogFeedModal'
import RestockModal from '@/components/feed/RestockModal'

export default function FeedLogsPage() {
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showLogModal, setShowLogModal] = useState(false)
  const [showRestockModal, setShowRestockModal] = useState(false)

  useEffect(() => { fetchLogs() }, [])

  const fetchLogs = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/feed')
      const data = await res.json()
      if (res.ok) {
        setLogs(data.feedLogs)
      } else {
        toast.error(data.error || 'Failed to load logs')
      }
    } catch {
      toast.error('Connection error')
    } finally {
      setLoading(false)
    }
  }

  const filteredLogs = logs.filter((log) =>
    log.flock.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.feedType.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const totalQty = filteredLogs.reduce((s: number, l: any) => s + l.quantity, 0)
  const totalCost = filteredLogs.reduce((s: number, l: any) => s + l.totalCost, 0)

  return (
    <div className="space-y-6 page-enter">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Feed Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Track consumption, inventory and feed efficiency</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchLogs} className="btn-secondary gap-1.5" disabled={loading}>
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

      {/* Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
              <Wheat className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Quantity</p>
              <p className="text-xl font-bold text-gray-900">{totalQty.toLocaleString()} kg</p>
            </div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Cost</p>
              <p className="text-xl font-bold text-gray-900">{formatCurrency(totalCost)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="section-card p-4">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              <input
                id="search-logs"
                type="text"
                placeholder="Search flock or feed type…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field pl-9 py-2 text-sm w-64"
              />
            </div>
            <button className="btn-secondary gap-1.5 py-2">
              <Filter className="w-4 h-4" />
              Filter
              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
            </button>
          </div>
          <p className="text-xs text-gray-400 font-medium">
            {filteredLogs.length} record{filteredLogs.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {/* Table */}
      <div className="section-card overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-green-500" />
            <span className="text-sm font-medium">Loading logs…</span>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
            <Wheat className="w-10 h-10 text-gray-200" />
            <div className="text-center">
              <p className="text-sm font-semibold text-gray-500">No feed logs found</p>
              <p className="text-xs text-gray-400 mt-1">Start by logging your first feed entry</p>
            </div>
            <button onClick={() => setShowLogModal(true)} className="btn-primary gap-1.5 mt-2">
              <Plus className="w-4 h-4" />
              Log Feed
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-100">
                  <th className="py-3.5 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider" scope="col">
                    <div className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />Date</div>
                  </th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider" scope="col">Flock</th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider" scope="col">Feed Type</th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider" scope="col">Quantity</th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider" scope="col">Cost</th>
                  <th className="py-3.5 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider" scope="col">Cost/kg</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-sm">
                {filteredLogs.map((log) => {
                  const cpkg = log.quantity > 0 ? log.totalCost / log.quantity : 0
                  return (
                    <tr key={log.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="py-3.5 px-6 font-medium text-gray-800">{formatDate(log.date)}</td>
                      <td className="py-3.5 px-6">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
                          {log.flock.name}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 font-medium text-gray-700">{log.feedType.name}</td>
                      <td className="py-3.5 px-6">
                        <span className="font-semibold text-gray-900">{log.quantity.toLocaleString()}</span>
                        <span className="text-gray-400 text-xs ml-1">{log.feedType.unit}</span>
                      </td>
                      <td className="py-3.5 px-6 font-semibold text-gray-900">{formatCurrency(log.totalCost)}</td>
                      <td className="py-3.5 px-6 text-gray-500 text-xs font-medium">{formatCurrency(cpkg)}/kg</td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot className="border-t-2 border-gray-100 bg-gray-50/50">
                <tr>
                  <td className="py-3 px-6 text-xs font-bold text-gray-500 uppercase" colSpan={3}>Totals</td>
                  <td className="py-3 px-6 text-sm font-bold text-gray-900">{totalQty.toLocaleString()} kg</td>
                  <td className="py-3 px-6 text-sm font-bold text-gray-900">{formatCurrency(totalCost)}</td>
                  <td className="py-3 px-6" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      <LogFeedModal open={showLogModal} onClose={() => setShowLogModal(false)} onSuccess={fetchLogs} />
      <RestockModal open={showRestockModal} onClose={() => setShowRestockModal(false)} onSuccess={fetchLogs} />
    </div>
  )
}
