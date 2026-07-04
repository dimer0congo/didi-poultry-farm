'use client'

import { useEffect, useState } from 'react'
import { Loader2, Package, Plus, AlertTriangle, RefreshCw, Search, TrendingDown, Archive, TrendingUp, ArrowDownUp } from 'lucide-react'
import { toast } from 'sonner'
import FeedTabs from '@/components/feed/FeedTabs'
import RestockModal from '@/components/feed/RestockModal'

function StockBadge({ qty }: { qty: number }) {
  if (qty <= 0) return <span className="badge badge-red">Out of Stock</span>
  if (qty < 100) return (
    <span className="badge badge-yellow flex items-center gap-1">
      <AlertTriangle className="w-3 h-3" /> Low Stock
    </span>
  )
  return <span className="badge badge-green">In Stock</span>
}

export default function FeedInventoryPage() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showRestockModal, setShowRestockModal] = useState(false)
  const [preselectedId, setPreselectedId] = useState<string | undefined>(undefined)

  const fetchInventory = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/inventory?category=FEED')
      const data = await res.json()
      if (res.ok) {
        setItems(data)
      } else {
        toast.error('Failed to load inventory')
      }
    } catch {
      toast.error('Connection error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchInventory() }, [])

  const filtered = items.filter((i) =>
    i.name.toLowerCase().includes(search.toLowerCase())
  )

  const totalItems = filtered.length
  const lowStockCount = filtered.filter((i) => i.quantity > 0 && i.quantity < 100).length
  const outOfStockCount = filtered.filter((i) => i.quantity <= 0).length
  const totalValue = filtered.reduce((s: number, i: any) => s + (i.quantity * (i.costPerUnit || 0)), 0)

  const openRestockFor = (id?: string) => {
    setPreselectedId(id)
    setShowRestockModal(true)
  }

  return (
    <div className="space-y-6 page-enter">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Feed Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Track consumption, inventory and feed efficiency</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchInventory} className="btn-secondary gap-1.5" disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button onClick={() => openRestockFor(undefined)} className="btn-secondary gap-1.5">
            <ArrowDownUp className="w-4 h-4" />
            Stock In/Out
          </button>
          <button onClick={() => openRestockFor(undefined)} className="btn-primary gap-1.5">
            <Plus className="w-4 h-4" />
            Add Stock
          </button>
        </div>
      </div>

      <FeedTabs />

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="kpi-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Items</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{totalItems}</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
              <Archive className="w-4 h-4 text-blue-500" />
            </div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Low Stock</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{lowStockCount}</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
            </div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Out of Stock</p>
              <p className="text-2xl font-bold text-red-600 mt-1">{outOfStockCount}</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
              <TrendingDown className="w-4 h-4 text-red-500" />
            </div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Value</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {totalValue > 0 ? `$${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'}
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-green-50 flex items-center justify-center shrink-0">
              <Package className="w-4 h-4 text-green-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Search Toolbar */}
      <div className="section-card p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search feed items…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-9 py-2 text-sm w-64"
            />
          </div>
          <p className="text-xs text-gray-400 font-medium">{filtered.length} item{filtered.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-green-500" />
          <span className="text-sm font-medium">Loading inventory…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="section-card">
          <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
            <Package className="w-10 h-10 text-gray-200" />
            <div className="text-center">
              <p className="text-sm font-semibold text-gray-500">No inventory items found</p>
              <p className="text-xs text-gray-400 mt-1">Create a feed type first — inventory is auto-created</p>
            </div>
            <button onClick={() => openRestockFor(undefined)} className="btn-primary gap-1.5 mt-2">
              <Plus className="w-4 h-4" />
              Add Stock
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((item) => {
            const stockPct = Math.min(100, (item.quantity / 500) * 100)
            const isLow = item.quantity > 0 && item.quantity < 100
            const isOut = item.quantity <= 0
            const barColor = isOut ? 'bg-red-400' : isLow ? 'bg-amber-400' : 'bg-green-500'

            return (
              <div
                key={item.id}
                className={`kpi-card group ${isLow ? 'border-amber-200 bg-amber-50/20' : isOut ? 'border-red-200 bg-red-50/20' : ''}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">
                    <Package className={`w-5 h-5 ${isOut ? 'text-red-400' : isLow ? 'text-amber-500' : 'text-blue-500'}`} />
                  </div>
                  <StockBadge qty={item.quantity} />
                </div>

                <h3 className="font-semibold text-gray-900 text-sm leading-tight mb-1">{item.name}</h3>

                <div className="mb-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-400">Stock level</span>
                    <span className="text-sm font-bold text-gray-900">
                      {item.quantity?.toLocaleString() ?? 0} <span className="text-xs font-normal text-gray-400">{item.unit}</span>
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-1.5">
                    <div className={`h-1.5 rounded-full transition-all ${barColor}`} style={{ width: `${stockPct}%` }} />
                  </div>
                </div>

                {/* Recent transactions */}
                {item.transactions?.length > 0 && (
                  <div className="border-t border-gray-100 pt-2.5 mb-3 space-y-1">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Recent</p>
                    {item.transactions.slice(0, 3).map((tx: any) => (
                      <div key={tx.id} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5">
                          {tx.type === 'IN'
                            ? <TrendingUp className="w-3 h-3 text-green-500" />
                            : <TrendingDown className="w-3 h-3 text-red-400" />
                          }
                          <span className={tx.type === 'IN' ? 'text-green-700 font-medium' : 'text-red-600 font-medium'}>
                            {tx.type === 'IN' ? '+' : '-'}{tx.quantity} {item.unit}
                          </span>
                        </div>
                        <span className="text-gray-400">{new Date(tx.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Action buttons */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => openRestockFor(item.id)}
                    className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-green-50 text-green-700 text-xs font-semibold hover:bg-green-100 transition-colors"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    Stock In
                  </button>
                  <button
                    onClick={() => openRestockFor(item.id)}
                    className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100 transition-colors"
                  >
                    <TrendingDown className="w-3.5 h-3.5" />
                    Stock Out
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <RestockModal
        open={showRestockModal}
        onClose={() => { setShowRestockModal(false); setPreselectedId(undefined) }}
        onSuccess={fetchInventory}
        preselectedItemId={preselectedId}
      />
    </div>
  )
}
