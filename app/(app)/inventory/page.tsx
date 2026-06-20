'use client'

import { useEffect, useState } from 'react'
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
} from 'lucide-react'
import { toast } from 'sonner'
import { formatDate } from '@/lib/utils'

interface Transaction {
  id: string
  itemId: string
  type: 'IN' | 'OUT'
  quantity: number
  date: string
  note: string | null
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
  { value: '', label: 'All Items' },
  { value: 'FEED', label: 'Feed Stock' },
  { value: 'EGGS', label: 'Egg Stock' },
  { value: 'MEDICINE', label: 'Medicines' },
  { value: 'EQUIPMENT', label: 'Equipment' },
  { value: 'OTHER', label: 'Other Supplies' },
]

export default function InventoryPage() {
  const now = new Date()
  const [items, setItems] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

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
      let url = '/api/inventory'
      if (activeCategory) url += `?category=${activeCategory}`
      const res = await fetch(url)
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
  }, [activeCategory])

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

  // Filter items by search query
  const filteredItems = items.filter((item) => item.name.toLowerCase().includes(searchQuery.toLowerCase()))

  // Quick stats
  const lowStockItems = items.filter((item) => item.quantity <= item.minStock)
  const expiringItems = items.filter((item) => {
    if (!item.expiryDate) return false
    const exp = new Date(item.expiryDate)
    const thirtyDaysFromNow = new Date()
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)
    return exp <= thirtyDaysFromNow
  })

  return (
    <div className="space-y-6">
      {/* Top action row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">Manage feed stocks, eggs, medication, tools and farm consumables.</p>
        </div>
        <button onClick={() => setShowItemModal(true)} className="btn-primary flex items-center gap-1.5 self-start sm:self-auto">
          <Plus className="w-4 h-4" />
          Add Item
        </button>
      </div>

      {/* Inventory stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
              <Package className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{items.length}</p>
              <p className="text-xs text-gray-500">Total Unique Items</p>
            </div>
          </div>
        </div>

        <div className={`kpi-card ${lowStockItems.length > 0 ? 'bg-amber-50/50 border-amber-200' : ''}`}>
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                lowStockItems.length > 0 ? 'bg-amber-100' : 'bg-green-50'
              }`}
            >
              <AlertCircle className={`w-5 h-5 ${lowStockItems.length > 0 ? 'text-amber-600' : 'text-green-600'}`} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{lowStockItems.length}</p>
              <p className="text-xs text-gray-500">Low Stock Alerts</p>
            </div>
          </div>
        </div>

        <div className={`kpi-card ${expiringItems.length > 0 ? 'bg-red-50/50 border-red-200' : ''}`}>
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                expiringItems.length > 0 ? 'bg-red-100' : 'bg-green-50'
              }`}
            >
              <Calendar className={`w-5 h-5 ${expiringItems.length > 0 ? 'text-red-600' : 'text-green-600'}`} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{expiringItems.length}</p>
              <p className="text-xs text-gray-500">Expiring in 30 Days</p>
            </div>
          </div>
        </div>

        <div className="kpi-card bg-emerald-50/20 border-emerald-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <p className="text-xs text-emerald-800 font-semibold">Inventory System</p>
              <p className="text-[11px] text-emerald-700 mt-0.5 leading-tight">
                Stock is automatically updated when Egg Production or Feed Logs are saved.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Warnings panel for Low Stock / Expiring */}
      {lowStockItems.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3 text-amber-800 text-xs">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <span className="font-bold">Low stock warning:</span> The following items have fallen below their minimum
            stock threshold: {lowStockItems.map((it) => `${it.name} (${it.quantity} ${it.unit})`).join(', ')}. Please
            purchase or restock.
          </div>
        </div>
      )}

      {/* Filter Category & Search Bar */}
      <div className="section-card p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Categories Tabs */}
        <div className="flex flex-wrap gap-1 bg-gray-100 p-1 rounded-xl w-full md:w-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setActiveCategory(cat.value)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                activeCategory === cat.value ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search inventory..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-9 py-1.5 text-xs"
            />
          </div>

          <button
            onClick={fetchInventory}
            className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors flex items-center justify-center border border-gray-200"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Inventory Items list */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full flex flex-col items-center justify-center py-16 text-gray-500">
            <Loader2 className="w-8 h-8 animate-spin text-green-600 mb-2" />
            <span>Loading inventory...</span>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="col-span-full text-center py-16 text-gray-500">
            <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-base font-medium">No items found</p>
            <p className="text-xs text-gray-400 mt-1">Try another category or add a new stock item.</p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const isLow = item.quantity <= item.minStock
            const isExpired = item.expiryDate && new Date(item.expiryDate) <= now
            return (
              <motion.div
                layout
                key={item.id}
                className="section-card p-5 flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden"
              >
                {/* Visual Top Bar */}
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider font-mono">
                      {item.category}
                    </span>
                    <h3 className="font-bold text-gray-900 text-base mt-0.5">{item.name}</h3>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    {isLow && (
                      <span className="bg-red-50 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-red-100">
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

                {/* Numbers */}
                <div className="py-2 flex items-baseline gap-1.5">
                  <span className="text-3xl font-extrabold text-gray-950">{item.quantity.toLocaleString()}</span>
                  <span className="text-sm text-gray-500 font-medium">{item.unit}</span>
                </div>

                {/* Expiry / Min Details */}
                <div className="text-xs text-gray-500 space-y-1.5 mt-3 pt-3 border-t border-gray-100">
                  <div className="flex justify-between">
                    <span>Min Stock Requirement:</span>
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

                {/* Action buttons inside card */}
                <div className="flex items-center gap-2 mt-5">
                  <button
                    onClick={() => {
                      setTxType('IN')
                      setShowStockModal(item)
                    }}
                    className="flex-1 py-2 px-3 border border-green-200 text-green-700 text-xs font-semibold rounded-xl bg-green-50/50 hover:bg-green-50 transition-colors flex items-center justify-center gap-1"
                  >
                    <ArrowDownLeft className="w-3.5 h-3.5" />
                    Stock In
                  </button>
                  <button
                    onClick={() => {
                      setTxType('OUT')
                      setShowStockModal(item)
                    }}
                    className="flex-1 py-2 px-3 border border-red-200 text-red-700 text-xs font-semibold rounded-xl bg-red-50/50 hover:bg-red-50 transition-colors flex items-center justify-center gap-1"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    Stock Out
                  </button>
                </div>
              </motion.div>
            )
          })
        )}
      </div>

      {/* Modal - Add Inventory Item */}
      <AnimatePresence>
        {showItemModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-gray-100"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-stone-50">
                <h3 className="font-bold text-gray-900 flex items-center gap-2 text-base">
                  <Package className="w-5 h-5 text-green-600" />
                  Add Inventory Item
                </h3>
                <button
                  onClick={() => setShowItemModal(false)}
                  className="text-gray-400 hover:text-gray-600 text-xl font-medium"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleItemSubmit} className="p-6 space-y-4">
                <div>
                  <label className="label">Item Name</label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Laying Cages, Disinfectant Spray"
                    className="input-field"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Category</label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="input-field"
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
                      placeholder="e.g. kg, liters, units"
                      className="input-field"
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
                      className="input-field"
                      min="0"
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Minimum Stock Alert</label>
                    <input
                      type="number"
                      step="any"
                      value={formMinStock}
                      onChange={(e) => setFormMinStock(e.target.value)}
                      className="input-field"
                      min="0"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Expiry Date (Optional)</label>
                  <input
                    type="date"
                    value={formExpiry}
                    onChange={(e) => setFormExpiry(e.target.value)}
                    className="input-field"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowItemModal(false)}
                    className="px-4 py-2 border border-gray-200 text-gray-700 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submittingItem} className="btn-primary py-2 px-5">
                    {submittingItem ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Item'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal - Stock Adjustment (In / Out) */}
      <AnimatePresence>
        {showStockModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-gray-100"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-stone-50">
                <h3 className="font-bold text-gray-900 flex items-center gap-2 text-base">
                  {txType === 'IN' ? (
                    <ArrowDownLeft className="w-5 h-5 text-green-600" />
                  ) : (
                    <ArrowUpRight className="w-5 h-5 text-red-600" />
                  )}
                  Stock Adjustment: {showStockModal.name}
                </h3>
                <button
                  onClick={() => setShowStockModal(null)}
                  className="text-gray-400 hover:text-gray-600 text-xl font-medium"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleTxSubmit} className="p-6 space-y-4">
                <div className="flex bg-gray-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setTxType('IN')}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                      txType === 'IN' ? 'bg-white text-green-700 shadow-xs' : 'text-gray-500'
                    }`}
                  >
                    Stock Intake (IN)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTxType('OUT')}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                      txType === 'OUT' ? 'bg-white text-red-700 shadow-xs' : 'text-gray-500'
                    }`}
                  >
                    Stock Release (OUT)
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
                      placeholder="e.g. 100"
                      className="input-field"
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
                      className="input-field"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Observation / Note</label>
                  <input
                    type="text"
                    value={txNote}
                    onChange={(e) => setTxNote(e.target.value)}
                    placeholder="e.g. Received new shipment, Damaged stock disposal"
                    className="input-field"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowStockModal(null)}
                    className="px-4 py-2 border border-gray-200 text-gray-700 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingTx}
                    className={`btn-primary py-2 px-5 ${txType === 'OUT' ? 'bg-red-600 hover:bg-red-700' : ''}`}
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
