'use client'

import { useEffect, useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  Package,
  ArrowDownLeft,
  ArrowUpRight,
  AlertCircle,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  Calendar,
  Layers,
  Sparkles,
  Filter,
  X,
  PieChart,
  Grid,
  TrendingUp,
  AlertTriangle,
  History,
  BookOpen
} from 'lucide-react'
import { toast } from 'sonner'
import { formatDate } from '@/lib/utils'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from 'recharts'

interface Transaction {
  id: string
  itemId: string
  type: 'IN' | 'OUT'
  quantity: number
  date: string
  note: string | null
  itemName?: string // UI decoration
  itemUnit?: string // UI decoration
}

interface InventoryItem {
  id: string
  name: string
  category: 'FEED' | 'EGGS' | 'MEDICINE' | 'EQUIPMENT' | 'OTHER'
  quantity: number
  unit: string
  minStock: number
  expiryDate: string | null
  transactions: Transaction[]
}

const CATEGORIES = [
  { value: 'ALL', label: 'All Items' },
  { value: 'FEED', label: 'Feed Stock' },
  { value: 'EGGS', label: 'Egg Stock' },
  { value: 'MEDICINE', label: 'Medicines' },
  { value: 'EQUIPMENT', label: 'Equipment' },
  { value: 'OTHER', label: 'Other Supplies' },
]

type SubPage = 'overview' | 'stock' | 'alerts' | 'history'

export default function InventoryPage() {
  const now = new Date()
  const [items, setItems] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [activeSubPage, setActiveSubPage] = useState<SubPage>('overview')

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL')
  const [showFilters, setShowFilters] = useState(false)

  // Modals
  const [showItemModal, setShowItemModal] = useState(false)
  const [showStockModal, setShowStockModal] = useState<null | { id: string; name: string; unit: string }>(null)

  // Item Form State
  const [formName, setFormName] = useState('')
  const [formCategory, setFormCategory] = useState('FEED')
  const [formQty, setFormQty] = useState('0')
  const [formUnit, setFormUnit] = useState('kg')
  const [formMinStock, setFormMinStock] = useState('10')
  const [formExpiry, setFormExpiry] = useState('')
  const [submittingItem, setSubmittingItem] = useState(false)

  // Transaction Form State
  const [txType, setTxType] = useState<'IN' | 'OUT'>('IN')
  const [txQty, setTxQty] = useState('')
  const [txNote, setTxNote] = useState('')
  const [txDate, setTxDate] = useState(new Date().toISOString().split('T')[0])
  const [submittingTx, setSubmittingTx] = useState(false)

  const fetchInventory = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/inventory')
      const data = await res.json()
      if (res.ok) {
        setItems(data)
      } else {
        toast.error(data.error || 'Failed to load inventory')
      }
    } catch {
      toast.error('Connection error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchInventory()
  }, [])

  const handleItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formName || !formCategory || formQty === '' || formUnit === '') {
      toast.error('Please fill required fields')
      return
    }

    setSubmittingItem(true)
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_item',
          name: formName,
          category: formCategory,
          quantity: formQty,
          unit: formUnit,
          minStock: formMinStock || 0,
          expiryDate: formExpiry || null,
        }),
      })

      const data = await res.json()
      if (res.ok) {
        toast.success('Inventory item created')
        setShowItemModal(false)
        setFormName('')
        setFormQty('0')
        setFormMinStock('10')
        setFormExpiry('')
        fetchInventory()
      } else {
        toast.error(data.error || 'Failed to create item')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSubmittingItem(false)
    }
  }

  const handleTxSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!showStockModal || !txQty) {
      toast.error('Please enter a quantity')
      return
    }

    setSubmittingTx(true)
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: showStockModal.id,
          type: txType,
          quantity: txQty,
          note: txNote,
          date: txDate,
        }),
      })

      const data = await res.json()
      if (res.ok) {
        toast.success('Stock adjusted successfully')
        setShowStockModal(null)
        setTxQty('')
        setTxNote('')
        fetchInventory()
      } else {
        toast.error(data.error || 'Failed to adjust stock')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSubmittingTx(false)
    }
  }

  // Clear filters
  const clearFilters = () => {
    setSearchQuery('')
    setSelectedCategory('ALL')
  }

  // Filtered Inventory Items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory
      return matchesSearch && matchesCategory
    })
  }, [items, searchQuery, selectedCategory])

  // Get active alerts count
  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (searchQuery) count++
    if (selectedCategory !== 'ALL') count++
    return count
  }, [searchQuery, selectedCategory])

  // Low stock and Expiring lists
  const lowStockItems = useMemo(() => items.filter((item) => item.quantity <= item.minStock), [items])
  const expiringItems = useMemo(() => {
    return items.filter((item) => {
      if (!item.expiryDate) return false
      const exp = new Date(item.expiryDate)
      const thirtyDaysFromNow = new Date()
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)
      return exp <= thirtyDaysFromNow
    })
  }, [items])

  // Categorical breakdown for charts
  const categoricalBreakdown = useMemo(() => {
    const map: Record<string, number> = {}
    items.forEach((item) => {
      map[item.category] = (map[item.category] || 0) + 1
    })
    return Object.entries(map).map(([name, count]) => ({ name, count }))
  }, [items])

  // Flat chronological array of all transactions across items
  const auditLogs = useMemo(() => {
    const list: Transaction[] = []
    items.forEach((item) => {
      if (item.transactions) {
        item.transactions.forEach((tx) => {
          list.push({
            ...tx,
            itemName: item.name,
            itemUnit: item.unit,
          })
        })
      }
    })
    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [items])

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner Row */}
      <div className="bg-gradient-to-r from-emerald-700 via-green-600 to-teal-700 rounded-2xl p-6 md:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 pointer-events-none transform translate-x-12 -translate-y-6">
          <Package className="w-96 h-96" />
        </div>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 relative z-10">
          <div>
            <span className="bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider backdrop-blur-xs">
              Supply Chain
            </span>
            <h2 className="text-3xl font-bold mt-2 tracking-tight">Poultry Stock & Inventory</h2>
            <p className="text-emerald-50/90 text-sm mt-1 max-w-xl">
              Track feed rations, medicines, vaccines, utilities, and commercial egg trays. Keep alerts active on falling assets or items nearing expiration.
            </p>
          </div>
          <button
            onClick={() => setShowItemModal(true)}
            className="px-5 py-3 bg-white hover:bg-emerald-50 text-emerald-800 text-sm font-bold rounded-xl transition-all shadow-md flex items-center gap-2 shrink-0"
          >
            <Plus className="w-4.5 h-4.5" />
            Add Stock Item
          </button>
        </div>
      </div>

      {/* Segmented Sub Pages Navigation */}
      <div className="border-b border-gray-200 bg-white px-4 rounded-xl shadow-xs flex items-center justify-between">
        <div className="flex space-x-1 md:space-x-2 py-2 overflow-x-auto">
          {[
            { id: 'overview', label: 'Dashboard', icon: Grid },
            { id: 'stock', label: 'Stock Ledger', icon: Package },
            { id: 'alerts', label: 'Alerts & Expiring', icon: AlertCircle },
            { id: 'history', label: 'Audit Trail', icon: History },
          ].map((tab) => {
            const Icon = tab.icon
            const isActive = activeSubPage === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveSubPage(tab.id as SubPage)
                  clearFilters()
                }}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 shadow-3xs'
                    : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-600' : 'text-gray-400'}`} />
                {tab.label}
              </button>
            )
          })}
        </div>

        <button
          onClick={fetchInventory}
          title="Refresh stocks list"
          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-semibold"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          <span className="hidden sm:inline">Sync Stock</span>
        </button>
      </div>

      {/* OVERVIEW DASHBOARD SUB-PAGE */}
      {activeSubPage === 'overview' && (
        <div className="space-y-6">
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs flex items-center justify-between hover:shadow-md transition-shadow">
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Unique Materials</p>
                <p className="text-2xl font-extrabold text-gray-900">{items.length}</p>
                <span className="text-xs text-emerald-600 font-semibold flex items-center gap-0.5">
                  Registered assets
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Package className="w-6 h-6 text-emerald-600" />
              </div>
            </div>

            <div className={`bg-white rounded-xl p-5 border border-gray-100 shadow-xs flex items-center justify-between hover:shadow-md transition-shadow ${lowStockItems.length > 0 ? 'border-amber-200 bg-amber-50/10' : ''}`}>
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Low Stock Warnings</p>
                <p className={`text-2xl font-extrabold ${lowStockItems.length > 0 ? 'text-amber-700' : 'text-gray-900'}`}>{lowStockItems.length}</p>
                <span className={`text-xs font-semibold flex items-center gap-0.5 ${lowStockItems.length > 0 ? 'text-amber-600' : 'text-gray-400'}`}>
                  Under safety bounds
                </span>
              </div>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${lowStockItems.length > 0 ? 'bg-amber-100' : 'bg-green-50'}`}>
                <AlertCircle className={`w-6 h-6 ${lowStockItems.length > 0 ? 'text-amber-600' : 'text-green-600'}`} />
              </div>
            </div>

            <div className={`bg-white rounded-xl p-5 border border-gray-100 shadow-xs flex items-center justify-between hover:shadow-md transition-shadow ${expiringItems.length > 0 ? 'border-red-200 bg-red-50/10' : ''}`}>
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Expiring Medicines</p>
                <p className={`text-2xl font-extrabold ${expiringItems.length > 0 ? 'text-red-700' : 'text-gray-900'}`}>{expiringItems.length}</p>
                <span className={`text-xs font-semibold flex items-center gap-0.5 ${expiringItems.length > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                  Critical threshold
                </span>
              </div>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${expiringItems.length > 0 ? 'bg-red-100' : 'bg-green-50'}`}>
                <Calendar className={`w-6 h-6 ${expiringItems.length > 0 ? 'text-red-600' : 'text-green-600'}`} />
              </div>
            </div>

            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Sync Integrations</p>
                <p className="text-xs text-emerald-800 font-bold leading-tight">Live Automatic Logs</p>
                <span className="text-[10px] text-gray-400 leading-tight block">
                  Egg Collections & Feed Sales updates stock bounds instantly.
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-indigo-600" />
              </div>
            </div>
          </div>

          {/* Alert panel warning */}
          {lowStockItems.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3 text-amber-800 text-xs">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <span className="font-bold">Replenishment required:</span> The following vital items are operating below safety thresholds:{' '}
                <span className="font-semibold">
                  {lowStockItems.map((it) => `${it.name} (${it.quantity} ${it.unit})`).join(', ')}
                </span>
                . Please review vendor replenishment schedules.
              </div>
            </div>
          )}

          {/* Categorical charts & recent updates */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs lg:col-span-2">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Material Distribution</h3>
                  <p className="text-xs text-gray-400">Total registered stock types categorized across warehouse shelves</p>
                </div>
              </div>

              <div className="h-72">
                {categoricalBreakdown.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoricalBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#9ca3af' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} />
                      <Tooltip formatter={(value) => [`${value} item(s)`, 'Count']} />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {categoricalBreakdown.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#10b981' : '#34d399'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400">
                    <Package className="w-12 h-12 text-gray-200 mb-2" />
                    <span>No materials loaded to chart</span>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Audit trail panel */}
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-bold text-gray-900 text-base">Recent stock actions</h3>
                    <p className="text-xs text-gray-400">Latest 5 logged stock movements</p>
                  </div>
                  <History className="w-5 h-5 text-gray-400" />
                </div>

                <div className="space-y-3.5">
                  {auditLogs.length === 0 ? (
                    <div className="text-center py-10 text-gray-400">
                      <span>No adjustments recorded yet.</span>
                    </div>
                  ) : (
                    auditLogs.slice(0, 5).map((log) => (
                      <div key={log.id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-100/50">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            log.type === 'IN' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                          }`}>
                            {log.type === 'IN' ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-gray-800 truncate">{log.itemName}</p>
                            <p className="text-[10px] text-gray-400 truncate">{log.note || 'Manual adjustment'}</p>
                          </div>
                        </div>
                        <div className={`text-xs font-bold whitespace-nowrap shrink-0 text-right ${
                          log.type === 'IN' ? 'text-emerald-700' : 'text-red-600'
                        }`}>
                          {log.type === 'IN' ? '+' : '-'}{log.quantity} {log.itemUnit}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 mt-4 flex items-center justify-between text-xs">
                <span className="text-gray-400">Audited inventory files</span>
                <button 
                  onClick={() => setActiveSubPage('history')} 
                  className="text-emerald-600 font-bold hover:underline"
                >
                  View Full Audit trail
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STOCK LEDGER SUB-PAGE */}
      {activeSubPage === 'stock' && (
        <div className="space-y-6">
          {/* Categories Selector & Advanced search bar */}
          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row gap-3">
              {/* Search bar input */}
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search item names, supplies, feed compounds or medicines..."
                  className="w-full input-field pl-10 pr-10 py-2.5 bg-gray-50 border-gray-200 rounded-xl focus:bg-white transition-all text-sm"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Advanced category filters */}
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all flex items-center gap-2 ${
                    activeFiltersCount > 0 || showFilters
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Filter className="w-4 h-4" />
                  <span>Category Selector</span>
                  {activeFiltersCount > 0 && (
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center">
                      {activeFiltersCount}
                    </span>
                  )}
                </button>

                {activeFiltersCount > 0 && (
                  <button
                    onClick={clearFilters}
                    className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 transition-all flex items-center"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Filter category options list */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="pt-3 border-t border-gray-100 flex flex-wrap gap-1.5">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.value}
                        onClick={() => setSelectedCategory(cat.value)}
                        className={`px-3.5 py-2 text-xs font-bold rounded-lg border transition-all ${
                          selectedCategory === cat.value
                            ? 'bg-emerald-500 text-white border-emerald-500'
                            : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Grid Render list of items cards */}
          {filteredItems.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 p-16 text-center text-gray-400">
              <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-base font-bold text-gray-700">No stock matches found</p>
              <p className="text-xs text-gray-400 mt-1">Try selecting another category filter or add a new stock item manually.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredItems.map((item) => {
                const isLow = item.quantity <= item.minStock
                const isExpired = item.expiryDate && new Date(item.expiryDate) <= now
                return (
                  <motion.div
                    layout
                    key={item.id}
                    className="bg-white rounded-xl border border-gray-100 p-5 flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden"
                  >
                    {/* Visual Top details */}
                    <div>
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider font-mono bg-gray-50 border px-1.5 py-0.5 rounded">
                            {item.category}
                          </span>
                          <h3 className="font-extrabold text-gray-900 text-base mt-2">{item.name}</h3>
                        </div>

                        <div className="flex flex-col items-end gap-1">
                          {isLow && (
                            <span className="bg-amber-50 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-100">
                              Low Stock
                            </span>
                          )}
                          {isExpired && (
                            <span className="bg-rose-50 text-rose-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-rose-100">
                              Expired
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Large quantity bounds */}
                      <div className="py-4 flex items-baseline gap-1.5">
                        <span className="text-3.5xl font-black text-gray-950">{item.quantity.toLocaleString()}</span>
                        <span className="text-sm text-gray-400 font-semibold">{item.unit}</span>
                      </div>
                    </div>

                    {/* Meta details footer details */}
                    <div className="text-xs text-gray-500 space-y-1.5 pt-3 border-t border-gray-100/80">
                      <div className="flex justify-between">
                        <span>Min Safety Threshold:</span>
                        <span className="font-semibold text-gray-700">
                          {item.minStock} {item.unit}
                        </span>
                      </div>
                      {item.expiryDate && (
                        <div className="flex justify-between">
                          <span>Expiry Date:</span>
                          <span className={`font-semibold ${isExpired ? 'text-red-600' : 'text-gray-700'}`}>
                            {formatDate(item.expiryDate)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Action controls */}
                    <div className="flex items-center gap-2 mt-5">
                      <button
                        onClick={() => {
                          setTxType('IN')
                          setShowStockModal(item)
                        }}
                        className="flex-1 py-2 px-3 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-xl bg-emerald-50/50 hover:bg-emerald-50 hover:text-emerald-800 transition-colors flex items-center justify-center gap-1"
                      >
                        <ArrowDownLeft className="w-3.5 h-3.5" />
                        Adjust Stock In
                      </button>
                      <button
                        onClick={() => {
                          setTxType('OUT')
                          setShowStockModal(item)
                        }}
                        className="flex-1 py-2 px-3 border border-red-200 text-red-700 text-xs font-bold rounded-xl bg-red-50/50 hover:bg-red-50 hover:text-red-800 transition-colors flex items-center justify-center gap-1"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        Adjust Stock Out
                      </button>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ALERTS AND EXPIRING MATERIALS VIEW */}
      {activeSubPage === 'alerts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Low stock card collection */}
          <div className="bg-white rounded-xl border border-gray-100 p-5 space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle className="w-5 h-5 text-amber-500" />
              <div>
                <h3 className="font-bold text-gray-900 text-base">Safety Warnings ({lowStockItems.length})</h3>
                <p className="text-xs text-gray-400">Stock items operating below set safety volumes</p>
              </div>
            </div>

            {lowStockItems.length === 0 ? (
              <div className="text-center py-10 text-gray-400 text-xs">
                <span>All materials maintain safe quantities.</span>
              </div>
            ) : (
              <div className="space-y-3">
                {lowStockItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3.5 rounded-xl border border-amber-100 bg-amber-50/20">
                    <div>
                      <p className="text-xs font-bold text-gray-900">{item.name}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5 uppercase tracking-wider font-semibold font-mono">
                        {item.category} • Required safety: {item.minStock} {item.unit}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-black text-amber-700">{item.quantity} {item.unit}</p>
                      <button 
                        onClick={() => {
                          setTxType('IN')
                          setShowStockModal(item)
                        }}
                        className="text-[9px] text-emerald-700 font-extrabold hover:underline"
                      >
                        Restock In
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Expiring materials alerts */}
          <div className="bg-white rounded-xl border border-gray-100 p-5 space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-5 h-5 text-red-500" />
              <div>
                <h3 className="font-bold text-gray-900 text-base">Upcoming Expirations ({expiringItems.length})</h3>
                <p className="text-xs text-gray-400">Biological medical items expiring within 30 days</p>
              </div>
            </div>

            {expiringItems.length === 0 ? (
              <div className="text-center py-10 text-gray-400 text-xs">
                <span>No medications or supplies near expiration.</span>
              </div>
            ) : (
              <div className="space-y-3">
                {expiringItems.map((item) => {
                  const isExpired = item.expiryDate && new Date(item.expiryDate) <= now
                  return (
                    <div key={item.id} className={`flex items-center justify-between p-3.5 rounded-xl border ${
                      isExpired ? 'border-red-100 bg-red-50/10' : 'border-gray-100 bg-gray-50/50'
                    }`}>
                      <div>
                        <p className="text-xs font-bold text-gray-900">{item.name}</p>
                        <p className={`text-[10px] font-semibold mt-0.5 ${isExpired ? 'text-red-500' : 'text-gray-400'}`}>
                          Expiry: {item.expiryDate ? formatDate(item.expiryDate) : '—'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-black text-gray-800">{item.quantity} {item.unit}</p>
                        <button 
                          onClick={() => {
                            setTxType('OUT')
                            setShowStockModal(item)
                          }}
                          className="text-[9px] text-red-600 font-extrabold hover:underline"
                        >
                          Dispose Out
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* FULL STOCK ADJUSTMENTS AUDIT TRAIL / LOGS */}
      {activeSubPage === 'history' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-xs overflow-hidden">
          <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 text-xs font-bold text-gray-500">
            CHRONOLOGICAL ADJUSTMENT HISTORY
          </div>

          {auditLogs.length === 0 ? (
            <div className="p-16 text-center text-gray-400">
              <History className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-base font-bold text-gray-700">No adjustments logged yet</p>
              <p className="text-xs text-gray-400 mt-1">Manual adjustments will compile here as stock transactions occur.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    <th className="py-4 px-6">Timestamp Date</th>
                    <th className="py-4 px-6">Material Item</th>
                    <th className="py-4 px-6">Type</th>
                    <th className="py-4 px-6">Quantity adjusted</th>
                    <th className="py-4 px-6">Audit Reference / Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50/30 transition-colors">
                      <td className="py-4 px-6 font-semibold text-gray-950 whitespace-nowrap">
                        {formatDate(log.date)}
                      </td>
                      <td className="py-4 px-6 font-semibold text-gray-900">
                        {log.itemName}
                      </td>
                      <td className="py-4 px-6">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold tracking-wider ${
                          log.type === 'IN' 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                            : 'bg-red-50 text-red-700 border border-red-100'
                        }`}>
                          {log.type === 'IN' ? 'RECEIVE (IN)' : 'RELEASE (OUT)'}
                        </span>
                      </td>
                      <td className={`py-4 px-6 font-bold text-sm ${
                        log.type === 'IN' ? 'text-emerald-700' : 'text-red-600'
                      }`}>
                        {log.type === 'IN' ? '+' : '-'}{log.quantity.toLocaleString()} {log.itemUnit}
                      </td>
                      <td className="py-4 px-6 text-gray-500">
                        {log.note || 'Manual stock posting'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL - ADD INVENTORY MANUALLY */}
      <AnimatePresence>
        {showItemModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-gray-100"
            >
              <div className="px-6 py-4.5 border-b border-gray-100 flex items-center justify-between bg-stone-50">
                <h3 className="font-extrabold text-gray-900 flex items-center gap-2 text-base">
                  <Package className="w-5 h-5 text-emerald-600" />
                  Define Warehouse Material
                </h3>
                <button
                  onClick={() => setShowItemModal(false)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleItemSubmit} className="p-6 space-y-4">
                <div>
                  <label className="label">Item Name</label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Broiler Starter Feed, Disinfectant Spray"
                    className="w-full input-field"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Category Shelf</label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full input-field"
                      required
                    >
                      <option value="FEED">Feed Stock</option>
                      <option value="EGGS">Egg Stock</option>
                      <option value="MEDICINE">Medicines</option>
                      <option value="EQUIPMENT">Equipment</option>
                      <option value="OTHER">Other Supplies</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Unit of Measure</label>
                    <input
                      type="text"
                      value={formUnit}
                      onChange={(e) => setFormUnit(e.target.value)}
                      placeholder="e.g. kg, bags, vials"
                      className="w-full input-field"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Initial Quantity</label>
                    <input
                      type="number"
                      step="any"
                      value={formQty}
                      onChange={(e) => setFormQty(e.target.value)}
                      className="w-full input-field"
                      min="0"
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Min Stock threshold</label>
                    <input
                      type="number"
                      step="any"
                      value={formMinStock}
                      onChange={(e) => setFormMinStock(e.target.value)}
                      className="w-full input-field"
                      min="0"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Expiry Date (biological materials)</label>
                  <input
                    type="date"
                    value={formExpiry}
                    onChange={(e) => setFormExpiry(e.target.value)}
                    className="w-full input-field"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowItemModal(false)}
                    className="px-4 py-2 border border-gray-200 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submittingItem} className="btn-primary py-2 px-5">
                    {submittingItem ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Commit Definition'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL - STOCK ADJUSTMENT */}
      <AnimatePresence>
        {showStockModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-gray-100"
            >
              <div className="px-6 py-4.5 border-b border-gray-100 flex items-center justify-between bg-stone-50">
                <h3 className="font-extrabold text-gray-900 flex items-center gap-2 text-base">
                  {txType === 'IN' ? (
                    <ArrowDownLeft className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <ArrowUpRight className="w-5 h-5 text-red-600" />
                  )}
                  Adjust: {showStockModal.name}
                </h3>
                <button
                  onClick={() => setShowStockModal(null)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleTxSubmit} className="p-6 space-y-4">
                <div className="flex bg-gray-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setTxType('IN')}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                      txType === 'IN' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-500'
                    }`}
                  >
                    Receive Stock (IN)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTxType('OUT')}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                      txType === 'OUT' ? 'bg-white text-red-700 shadow-xs' : 'text-gray-500'
                    }`}
                  >
                    Release Stock (OUT)
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Quantity ({showStockModal.unit})</label>
                    <input
                      type="number"
                      step="any"
                      value={txQty}
                      onChange={(e) => setTxQty(e.target.value)}
                      placeholder="0.00"
                      className="w-full input-field"
                      min="0.1"
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Adjustment Date</label>
                    <input
                      type="date"
                      value={txDate}
                      onChange={(e) => setTxDate(e.target.value)}
                      className="w-full input-field"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Audit Observation / Memo</label>
                  <input
                    type="text"
                    value={txNote}
                    onChange={(e) => setTxNote(e.target.value)}
                    placeholder="e.g. Shipment batch code, damaged stock waste disposal"
                    className="w-full input-field"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowStockModal(null)}
                    className="px-4 py-2 border border-gray-200 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingTx}
                    className={`btn-primary py-2 px-5 ${txType === 'OUT' ? 'bg-red-600 hover:bg-red-700 border-red-600' : ''}`}
                  >
                    {submittingTx ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Adjustment'}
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
