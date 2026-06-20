'use client'

import { useEffect, useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  ShoppingCart,
  DollarSign,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  CheckCircle,
  Clock,
  Printer,
  X,
  Bird,
  Egg,
  TrendingUp,
  Filter,
  PieChart,
  Grid,
  TrendingDown,
  ChevronRight,
  BookOpen,
  Calendar,
  AlertTriangle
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
  AreaChart,
  Area,
  Cell,
} from 'recharts'

interface SaleItem {
  id: string
  description: string
  quantity: number
  unitPrice: number
  amount: number
}

interface SaleOrder {
  id: string
  type: 'EGGS' | 'BIRDS'
  date: string
  customerName: string
  status: 'PENDING' | 'PAID' | 'CANCELLED'
  totalAmount: number
  paidAmount: number
  notes: string | null
  createdAt: string
  saleItems: SaleItem[]
}

interface Flock {
  id: string
  name: string
  currentQuantity: number
}

type SubPage = 'overview' | 'eggs' | 'birds' | 'analytics'

export default function SalesPage() {
  const [orders, setOrders] = useState<SaleOrder[]>([])
  const [flocks, setFlocks] = useState<Flock[]>([])
  const [loading, setLoading] = useState(true)
  const [activeSubPage, setActiveSubPage] = useState<SubPage>('overview')

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [minAmount, setMinAmount] = useState('')
  const [maxAmount, setMaxAmount] = useState('')
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc')
  const [showFilters, setShowFilters] = useState(false)

  // Modals
  const [showOrderModal, setShowOrderModal] = useState(false)
  const [invoiceOrder, setInvoiceOrder] = useState<SaleOrder | null>(null)

  // Form State
  const [formType, setFormType] = useState<'EGGS' | 'BIRDS'>('EGGS')
  const [formFlockId, setFormFlockId] = useState('')
  const [formCustomer, setFormCustomer] = useState('')
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0])
  const [formStatus, setFormStatus] = useState<'PENDING' | 'PAID'>('PAID')
  const [formPaidAmount, setFormPaidAmount] = useState('')
  const [formNotes, setFormNotes] = useState('')

  // Line items
  const [items, setItems] = useState<Array<{ description: string; quantity: string; unitPrice: string }>>([
    { description: 'Fresh Eggs (Trays)', quantity: '10', unitPrice: '4.50' },
  ])

  const [submitting, setSubmitting] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/sales')
      const data = await res.json()
      if (res.ok) {
        setOrders(data)
      } else {
        toast.error(data.error || 'Failed to load sales')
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
        setFlocks(data.filter((f: any) => f.currentQuantity > 0 && f.deletedAt === null))
      }
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    fetchData()
    fetchFlocks()
  }, [])

  // Auto-set item description when type changes
  useEffect(() => {
    if (formType === 'EGGS') {
      setItems([{ description: 'Fresh Eggs (Trays)', quantity: '10', unitPrice: '4.50' }])
    } else {
      setItems([{ description: 'Live Broiler Birds', quantity: '50', unitPrice: '6.00' }])
      if (flocks.length > 0 && !formFlockId) {
        setFormFlockId(flocks[0].id)
      }
    }
  }, [formType, flocks])

  // Helper: calculate form totals
  const formTotalAmount = useMemo(() => {
    return items.reduce((sum, item) => {
      const q = parseFloat(item.quantity || '0')
      const p = parseFloat(item.unitPrice || '0')
      return sum + q * p
    }, 0)
  }, [items])

  // Auto-set paid amount if PAID status is selected
  useEffect(() => {
    if (formStatus === 'PAID') {
      setFormPaidAmount(formTotalAmount.toFixed(2))
    } else {
      setFormPaidAmount('0.00')
    }
  }, [formStatus, formTotalAmount])

  const handleAddItemRow = () => {
    setItems([...items, { description: '', quantity: '1', unitPrice: '0.00' }])
  }

  const handleRemoveItemRow = (idx: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== idx))
    }
  }

  const handleItemChange = (idx: number, field: string, value: string) => {
    const updated = [...items]
    updated[idx] = { ...updated[idx], [field]: value }
    setItems(updated)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (items.some((i) => !i.description || !i.quantity || !i.unitPrice)) {
      toast.error('All items must have description, quantity, and price')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: formType,
          date: formDate,
          customerName: formCustomer,
          status: formStatus,
          paidAmount: formPaidAmount,
          notes: formNotes,
          saleItems: items,
          flockId: formType === 'BIRDS' ? formFlockId : undefined,
        }),
      })

      const data = await res.json()
      if (res.ok) {
        toast.success('Sale Order created successfully')
        setShowOrderModal(false)
        setFormCustomer('')
        setFormNotes('')
        fetchData()
        fetchFlocks()
      } else {
        toast.error(data.error || 'Failed to create sale order')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSubmitting(false)
    }
  }

  // Clear search and filter params
  const clearFilters = () => {
    setSearchQuery('')
    setSelectedStatus('ALL')
    setStartDate('')
    setEndDate('')
    setMinAmount('')
    setMaxAmount('')
    setSortBy('date-desc')
  }

  // Filter & sort order list
  const filteredOrders = useMemo(() => {
    const ordersSubset =
      activeSubPage === 'eggs'
        ? orders.filter((o) => o.type === 'EGGS')
        : activeSubPage === 'birds'
        ? orders.filter((o) => o.type === 'BIRDS')
        : orders

    return ordersSubset
      .filter((o) => {
        // Search query filter (matches customer name, ID, or item descriptions)
        const matchSearch =
          o.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
          o.saleItems.some((item) => item.description.toLowerCase().includes(searchQuery.toLowerCase()))

        // Status filter
        const matchStatus = selectedStatus === 'ALL' || o.status === selectedStatus

        // Date bounds filter
        const oDate = new Date(o.date.split('T')[0]).getTime()
        const matchStart = !startDate ? true : oDate >= new Date(startDate).getTime()
        const matchEnd = !endDate ? true : oDate <= new Date(endDate).getTime()

        // Amount filter
        const matchMin = !minAmount ? true : o.totalAmount >= parseFloat(minAmount)
        const matchMax = !maxAmount ? true : o.totalAmount <= parseFloat(maxAmount)

        return matchSearch && matchStatus && matchStart && matchEnd && matchMin && matchMax
      })
      .sort((a, b) => {
        if (sortBy === 'date-desc') return new Date(b.date).getTime() - new Date(a.date).getTime()
        if (sortBy === 'date-asc') return new Date(a.date).getTime() - new Date(b.date).getTime()
        if (sortBy === 'amount-desc') return b.totalAmount - a.totalAmount
        if (sortBy === 'amount-asc') return a.totalAmount - b.totalAmount
        return 0
      })
  }, [orders, activeSubPage, searchQuery, selectedStatus, startDate, endDate, minAmount, maxAmount, sortBy])

  // Count active filters
  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (searchQuery) count++
    if (selectedStatus !== 'ALL') count++
    if (startDate) count++
    if (endDate) count++
    if (minAmount) count++
    if (maxAmount) count++
    return count
  }, [searchQuery, selectedStatus, startDate, endDate, minAmount, maxAmount])

  // Key Calculations
  const totalRev = useMemo(() => orders.reduce((sum, o) => sum + o.totalAmount, 0), [orders])
  const totalPaid = useMemo(() => orders.reduce((sum, o) => sum + o.paidAmount, 0), [orders])
  const totalDue = totalRev - totalPaid

  // Chart data: Sales history over active dates
  const salesChartData = useMemo(() => {
    const sMap: Record<string, { date: string; billed: number; collected: number }> = {}
    orders.forEach((o) => {
      const key = o.date.split('T')[0]
      if (!sMap[key]) sMap[key] = { date: key, billed: 0, collected: 0 }
      sMap[key].billed += o.totalAmount
      sMap[key].collected += o.paidAmount
    })

    return Object.values(sMap)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-15) // last 15 active dates
  }, [orders])

  // Breakdown metrics
  const eggSalesVolume = useMemo(() => {
    return orders
      .filter((o) => o.type === 'EGGS')
      .reduce((sum, o) => sum + o.totalAmount, 0)
  }, [orders])

  const birdSalesVolume = useMemo(() => {
    return orders
      .filter((o) => o.type === 'BIRDS')
      .reduce((sum, o) => sum + o.totalAmount, 0)
  }, [orders])

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner Row */}
      <div className="bg-gradient-to-r from-green-700 via-emerald-600 to-teal-700 rounded-2xl p-6 md:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 pointer-events-none transform translate-x-12 -translate-y-6">
          <ShoppingCart className="w-96 h-96" />
        </div>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 relative z-10">
          <div>
            <span className="bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider backdrop-blur-xs">
              Sales Suite
            </span>
            <h2 className="text-3xl font-bold mt-2 tracking-tight">Poultry Invoicing & Sales</h2>
            <p className="text-emerald-50/90 text-sm mt-1 max-w-xl">
              Log commercial egg batches and broiler bird sales. Issue beautiful printable invoices, monitor customer credit limits, and accelerate cash collection.
            </p>
          </div>
          <button
            onClick={() => setShowOrderModal(true)}
            className="px-5 py-3 bg-white hover:bg-emerald-50 text-emerald-800 text-sm font-bold rounded-xl transition-all shadow-md flex items-center gap-2 shrink-0"
          >
            <Plus className="w-4.5 h-4.5" />
            New Sale Order
          </button>
        </div>
      </div>

      {/* Segmented Sub Pages Navigation */}
      <div className="border-b border-gray-200 bg-white px-4 rounded-xl shadow-xs flex items-center justify-between">
        <div className="flex space-x-1 md:space-x-2 py-2 overflow-x-auto">
          {[
            { id: 'overview', label: 'Dashboard', icon: Grid },
            { id: 'eggs', label: 'Egg Invoices', icon: Egg },
            { id: 'birds', label: 'Live Bird Orders', icon: Bird },
            { id: 'analytics', label: 'Sales Metrics', icon: PieChart },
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
          onClick={fetchData}
          title="Refresh sales list"
          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-semibold"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          <span className="hidden sm:inline">Sync Sales</span>
        </button>
      </div>

      {/* OVERVIEW DASHBOARD SUB-PAGE */}
      {activeSubPage === 'overview' && (
        <div className="space-y-6">
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs flex items-center justify-between hover:shadow-md transition-shadow">
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Gross Billed</p>
                <p className="text-2xl font-extrabold text-gray-900">{formatCurrency(totalRev)}</p>
                <span className="text-xs text-emerald-600 font-semibold flex items-center gap-0.5">
                  <TrendingUp className="w-3.5 h-3.5" /> Total Invoiced
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-emerald-600" />
              </div>
            </div>

            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs flex items-center justify-between hover:shadow-md transition-shadow">
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Collected cash</p>
                <p className="text-2xl font-extrabold text-gray-900">{formatCurrency(totalPaid)}</p>
                <span className="text-xs text-blue-600 font-semibold flex items-center gap-0.5">
                  <CheckCircle className="w-3.5 h-3.5" /> Settled Balances
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-blue-600" />
              </div>
            </div>

            <div className={`bg-white rounded-xl p-5 border border-gray-100 shadow-xs flex items-center justify-between hover:shadow-md transition-shadow ${totalDue > 0 ? 'border-amber-200/60' : ''}`}>
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Outstanding Accounts</p>
                <p className="text-2xl font-extrabold text-gray-900">{formatCurrency(totalDue)}</p>
                <span className={`text-xs font-semibold flex items-center gap-0.5 ${totalDue > 0 ? 'text-amber-600' : 'text-gray-400'}`}>
                  <Clock className="w-3.5 h-3.5" /> Receivables Due
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center">
                <Clock className="w-6 h-6 text-amber-600" />
              </div>
            </div>

            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs flex items-center justify-between hover:shadow-md transition-shadow">
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Issued Invoices</p>
                <p className="text-2xl font-extrabold text-gray-900">{orders.length}</p>
                <span className="text-xs text-indigo-600 font-semibold">
                  Commercial trade orders
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center">
                <ShoppingCart className="w-6 h-6 text-indigo-600" />
              </div>
            </div>
          </div>

          {/* Visual chart and recent postings */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Sales performance trend line chart */}
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs lg:col-span-2">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Trade Revenue & Collections</h3>
                  <p className="text-xs text-gray-400">Total invoice billing vs collections over recent postings</p>
                </div>
                <div className="flex items-center gap-4 text-xs font-semibold">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    <span className="text-gray-500">Billed</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                    <span className="text-gray-500">Collected</span>
                  </div>
                </div>
              </div>

              <div className="h-72">
                {salesChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={salesChartData}>
                      <defs>
                        <linearGradient id="colorBilled" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorCollected" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #f3f4f6', borderRadius: '12px' }}
                        formatter={(value) => [`$${parseFloat(value as string).toFixed(2)}`, '']} 
                      />
                      <Area
                        type="monotone"
                        dataKey="billed"
                        stroke="#10b981"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorBilled)"
                        name="Billed"
                      />
                      <Area
                        type="monotone"
                        dataKey="collected"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorCollected)"
                        name="Collected"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400">
                    <ShoppingCart className="w-12 h-12 text-gray-200 mb-2" />
                    <span>Insufficient transaction history to chart trend lines</span>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Invoices list panel */}
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-bold text-gray-900 text-base">Recent Billings</h3>
                    <p className="text-xs text-gray-400">Latest 5 commercial invoice bookings</p>
                  </div>
                  <BookOpen className="w-5 h-5 text-gray-400" />
                </div>

                <div className="space-y-3.5">
                  {orders.length === 0 ? (
                    <div className="text-center py-10 text-gray-400">
                      <span>No invoice orders booked yet.</span>
                    </div>
                  ) : (
                    orders.slice(0, 5).map((o) => (
                      <div 
                        key={o.id} 
                        onClick={() => setInvoiceOrder(o)}
                        className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-100/50 hover:bg-gray-100/30 transition-all cursor-pointer group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                            o.type === 'EGGS' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'
                          }`}>
                            {o.type === 'EGGS' ? <Egg className="w-5 h-5" /> : <Bird className="w-5 h-5" />}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-gray-800 truncate group-hover:text-emerald-700 transition-colors">
                              {o.customerName}
                            </p>
                            <p className="text-[10px] text-gray-400 font-semibold flex items-center gap-1.5">
                              <span>INV-{o.id.slice(-6).toUpperCase()}</span>
                              <span>•</span>
                              <span>{formatDate(o.date)}</span>
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold text-gray-950">{formatCurrency(o.totalAmount)}</p>
                          <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded ${
                            o.status === 'PAID' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                          }`}>
                            {o.status}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 mt-4 flex items-center justify-between text-xs">
                <span className="text-gray-400">Ready to audit trades</span>
                <div className="flex gap-2 font-bold text-emerald-600">
                  <button onClick={() => setActiveSubPage('eggs')} className="hover:underline">Eggs Ledger</button>
                  <span className="text-gray-200">|</span>
                  <button onClick={() => setActiveSubPage('birds')} className="hover:underline">Birds Ledger</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SEGMENTED SALES TABLES LIST (EGGS AND BIRDS) */}
      {(activeSubPage === 'eggs' || activeSubPage === 'birds') && (
        <div className="space-y-6">
          {/* Main search and advanced filters drawer */}
          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row gap-3">
              {/* Upgraded search input */}
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search customer, invoice ID, or product lines...`}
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

              {/* Advanced Filter triggers */}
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
                  <span>Advanced Filters</span>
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

            {/* Filter drawer logic */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="pt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    {/* Status Dropdown */}
                    <div>
                      <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1 block">Trade Status</label>
                      <select
                        value={selectedStatus}
                        onChange={(e) => setSelectedStatus(e.target.value)}
                        className="w-full input-field py-2 bg-gray-50 border-gray-200 rounded-lg text-xs"
                      >
                        <option value="ALL">All Payments</option>
                        <option value="PAID">PAID</option>
                        <option value="PENDING">PENDING</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </div>

                    {/* Date bounds */}
                    <div>
                      <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1 block">Start Date</label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full input-field py-1.5 bg-gray-50 border-gray-200 rounded-lg text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1 block">End Date</label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full input-field py-1.5 bg-gray-50 border-gray-200 rounded-lg text-xs"
                      />
                    </div>

                    {/* Sorting directions */}
                    <div>
                      <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1 block">Sort Orders</label>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        className="w-full input-field py-2 bg-gray-50 border-gray-200 rounded-lg text-xs"
                      >
                        <option value="date-desc">Newest Date First</option>
                        <option value="date-asc">Oldest Date First</option>
                        <option value="amount-desc">Highest Revenue First</option>
                        <option value="amount-asc">Lowest Revenue First</option>
                      </select>
                    </div>

                    {/* Amount Range Bounds */}
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1 block">Total Revenue Bounds ($)</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          placeholder="Min Amount"
                          value={minAmount}
                          onChange={(e) => setMinAmount(e.target.value)}
                          className="w-full input-field py-1.5 bg-gray-50 border-gray-200 rounded-lg text-xs"
                        />
                        <span className="text-gray-400 text-xs">-</span>
                        <input
                          type="number"
                          placeholder="Max Amount"
                          value={maxAmount}
                          onChange={(e) => setMaxAmount(e.target.value)}
                          className="w-full input-field py-1.5 bg-gray-50 border-gray-200 rounded-lg text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Sales invoice list rendering table */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-xs overflow-hidden">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-gray-500">
                <Loader2 className="w-10 h-10 animate-spin text-emerald-600 mb-2" />
                <span className="font-semibold text-sm">Syncing with trade invoicing system...</span>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="text-center py-24 text-gray-400 max-w-md mx-auto space-y-4">
                <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center mx-auto border border-gray-100">
                  <Search className="w-7 h-7 text-gray-300" />
                </div>
                <div>
                  <p className="text-base font-bold text-gray-700">No invoices match</p>
                  <p className="text-xs text-gray-400 mt-1">
                    We couldn't find any poultry transactions that match your current search criteria. Try modifying filter parameters.
                  </p>
                </div>
                {activeFiltersCount > 0 && (
                  <button
                    onClick={clearFilters}
                    className="px-4 py-2 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg hover:bg-emerald-100 transition-colors"
                  >
                    Reset All Filters
                  </button>
                )}
              </div>
            ) : (
              <div>
                {/* Meta details header bar */}
                <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 flex items-center justify-between text-xs font-bold text-gray-500">
                  <span>SHOWING {filteredOrders.length} REGISTERED INVOICE(S)</span>
                  <span className="text-emerald-700 font-extrabold uppercase">
                    Cumulative sum: {formatCurrency(filteredOrders.reduce((s, o) => s + o.totalAmount, 0))}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        <th className="py-4 px-6">Invoice Number</th>
                        <th className="py-4 px-6">Posting Date</th>
                        <th className="py-4 px-6">Customer / Client Name</th>
                        <th className="py-4 px-6">Product Line</th>
                        <th className="py-4 px-6">Total Amount</th>
                        <th className="py-4 px-6">Outstanding</th>
                        <th className="py-4 px-6">Payment Status</th>
                        <th className="py-4 px-6 text-right">Documents</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                      {filteredOrders.map((o) => (
                        <tr key={o.id} className="hover:bg-gray-50/30 transition-colors">
                          <td className="py-4 px-6 font-mono text-xs font-semibold text-gray-950 whitespace-nowrap">
                            INV-{o.id.slice(-6).toUpperCase()}
                          </td>
                          <td className="py-4 px-6 whitespace-nowrap">
                            {formatDate(o.date)}
                          </td>
                          <td className="py-4 px-6 font-semibold text-gray-900">
                            {o.customerName}
                          </td>
                          <td className="py-4 px-6">
                            <span className="flex items-center gap-1.5 text-xs text-gray-600">
                              {o.type === 'EGGS' ? <Egg className="w-3.5 h-3.5 text-amber-500" /> : <Bird className="w-3.5 h-3.5 text-emerald-500" />}
                              {o.type === 'EGGS' ? 'Fresh Eggs' : 'Live Birds'}
                            </span>
                          </td>
                          <td className="py-4 px-6 font-bold text-gray-950">
                            {formatCurrency(o.totalAmount)}
                          </td>
                          <td className="py-4 px-6 text-xs text-gray-500 font-semibold">
                            {o.totalAmount - o.paidAmount > 0 ? (
                              <span className="text-red-500">{formatCurrency(o.totalAmount - o.paidAmount)}</span>
                            ) : (
                              <span className="text-emerald-600">— Paid</span>
                            )}
                          </td>
                          <td className="py-4 px-6">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[9px] font-bold ${
                                o.status === 'PAID'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                  : 'bg-amber-50 text-amber-700 border border-amber-100'
                              }`}
                            >
                              {o.status}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-right">
                            <button
                              onClick={() => setInvoiceOrder(o)}
                              className="text-xs text-emerald-700 hover:text-white font-semibold bg-emerald-50 hover:bg-emerald-600 border border-emerald-100 py-1 px-3 rounded-lg flex items-center gap-1.5 ml-auto transition-colors"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              View Invoice
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SALES PERFORMANCE METRICS AND ANALYTICS SUB PAGE */}
      {activeSubPage === 'analytics' && (
        <div className="space-y-6">
          {/* Top highlights layout */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Collection Settled Rate</h4>
              <p className="text-2xl font-black text-gray-900">
                {totalRev > 0 ? ((totalPaid / totalRev) * 100).toFixed(1) : '0.0'}%
              </p>
              <div className="w-full bg-gray-100 h-2 rounded-full mt-3 overflow-hidden">
                <div 
                  className="bg-emerald-500 h-full rounded-full" 
                  style={{ width: `${Math.min(totalRev > 0 ? (totalPaid / totalRev) * 100 : 0, 100)}%` }}
                ></div>
              </div>
              <p className="text-[10px] text-gray-400 mt-2">Percentage of billed invoices settled as paid revenue cash flow.</p>
            </div>

            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Average Invoice size</h4>
              <p className="text-2xl font-black text-gray-900">
                {orders.length > 0 ? formatCurrency(totalRev / orders.length) : '$0.00'}
              </p>
              <div className="flex gap-1 items-center text-[10px] text-emerald-600 font-semibold mt-3">
                <TrendingUp className="w-3 h-3" /> Average ticket size of corporate trade
              </div>
              <p className="text-[10px] text-gray-400 mt-1">Derived across overall invoiced bookings.</p>
            </div>

            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Trade split comparison</h4>
              <div className="flex justify-between items-center mt-2.5">
                <div>
                  <p className="text-xs font-semibold text-gray-400">Egg Sales</p>
                  <p className="text-base font-bold text-amber-600">{formatCurrency(eggSalesVolume)}</p>
                </div>
                <div className="border-l border-gray-100 pl-4">
                  <p className="text-xs font-semibold text-gray-400">Bird Sales</p>
                  <p className="text-base font-bold text-emerald-600">{formatCurrency(birdSalesVolume)}</p>
                </div>
              </div>
              <p className="text-[10px] text-gray-400 mt-3.5">Distribution comparing fresh tray egg trade vs flock broilers.</p>
            </div>
          </div>

          {/* Breakdown graphics charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <PieChart className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="font-bold text-gray-900 text-sm">Revenue Categories</h3>
                  <p className="text-xs text-gray-400">Comparing live stock trades against egg stock distributions</p>
                </div>
              </div>

              {orders.length > 0 ? (
                <div className="space-y-4">
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={[
                        { name: 'Egg Sales', volume: eggSalesVolume },
                        { name: 'Live Birds', volume: birdSalesVolume }
                      ]}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip formatter={(value) => [`$${value}`, 'Revenue']} />
                        <Bar dataKey="volume" radius={[4, 4, 0, 0]}>
                          <Cell fill="#f59e0b" />
                          <Cell fill="#10b981" />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : (
                <div className="text-center py-16 text-gray-400">
                  <span>No sales metrics booked yet</span>
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                <div>
                  <h3 className="font-bold text-gray-900 text-sm">Credit Risk & Arrears</h3>
                  <p className="text-xs text-gray-400">Overview of paid settled versus unpaid outstanding debt</p>
                </div>
              </div>

              {orders.length > 0 ? (
                <div className="space-y-4">
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={[
                        { name: 'Collected', amount: totalPaid },
                        { name: 'Receivable Due', amount: totalDue }
                      ]}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip formatter={(value) => [`$${value}`, 'Amount']} />
                        <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                          <Cell fill="#3b82f6" />
                          <Cell fill="#ef4444" />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : (
                <div className="text-center py-16 text-gray-400">
                  <span>No data loaded to compute credits</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SALES ORDER MODAL FORM */}
      <AnimatePresence>
        {showOrderModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-2xl w-full overflow-hidden border border-gray-100 flex flex-col max-h-[90vh]"
            >
              <div className="px-6 py-4.5 border-b border-gray-100 flex items-center justify-between bg-stone-50">
                <h3 className="font-extrabold text-gray-900 flex items-center gap-2 text-base">
                  <ShoppingCart className="w-5 h-5 text-emerald-600" />
                  New Commercial Sale Invoice
                </h3>
                <button
                  onClick={() => setShowOrderModal(false)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Sale Category</label>
                    <select
                      value={formType}
                      onChange={(e) => setFormType(e.target.value as any)}
                      className="w-full input-field"
                      required
                    >
                      <option value="EGGS">Fresh Farm Eggs</option>
                      <option value="BIRDS">Live Birds (Broilers/Layers)</option>
                    </select>
                  </div>

                  {formType === 'BIRDS' && (
                    <div>
                      <label className="label">Deduct Source Flock</label>
                      <select
                        value={formFlockId}
                        onChange={(e) => setFormFlockId(e.target.value)}
                        className="w-full input-field"
                        required
                      >
                        {flocks.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name} ({f.currentQuantity} heads remaining)
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Customer Client Name</label>
                    <input
                      type="text"
                      value={formCustomer}
                      onChange={(e) => setFormCustomer(e.target.value)}
                      placeholder="e.g. Gourmet Foods Inc."
                      className="w-full input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Invoice Booking Date</label>
                    <input
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      className="w-full input-field"
                      required
                    />
                  </div>
                </div>

                {/* Dynamic Line items list */}
                <div className="space-y-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Product Line Items</h4>
                    <button
                      type="button"
                      onClick={handleAddItemRow}
                      className="text-xs text-emerald-600 hover:text-emerald-700 font-bold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Line
                    </button>
                  </div>

                  <div className="space-y-2">
                    {items.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                          placeholder="Item description"
                          className="input-field flex-1 py-1.5 text-xs"
                          required
                        />
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                          placeholder="Qty"
                          className="input-field w-20 py-1.5 text-xs text-center"
                          min="0.01"
                          step="any"
                          required
                        />
                        <input
                          type="number"
                          value={item.unitPrice}
                          onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                          placeholder="Price"
                          className="input-field w-24 py-1.5 text-xs text-center"
                          min="0"
                          step="any"
                          required
                        />
                        <div className="text-xs font-bold text-gray-800 w-16 text-right pr-1">
                          ${(parseFloat(item.quantity || '0') * parseFloat(item.unitPrice || '0')).toFixed(2)}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveItemRow(idx)}
                          className="p-1 text-gray-400 hover:text-red-500"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Subtotals & Credit states */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-gray-100">
                  <div>
                    <label className="label">Posting Credit Status</label>
                    <select
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as any)}
                      className="w-full input-field"
                    >
                      <option value="PAID">PAID (Clear balance)</option>
                      <option value="PENDING">PENDING (Invoiced debt)</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Amount Settled ($)</label>
                    <input
                      type="number"
                      step="any"
                      value={formPaidAmount}
                      onChange={(e) => setFormPaidAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full input-field"
                      required
                    />
                  </div>
                </div>

                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 flex justify-between items-center mt-2">
                  <span className="text-sm font-bold text-emerald-800">Aggregate Total Invoice:</span>
                  <span className="text-xl font-black text-emerald-950">${formTotalAmount.toFixed(2)}</span>
                </div>

                <div>
                  <label className="label">Client Agreement Notes</label>
                  <input
                    type="text"
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    placeholder="e.g. 15-day delivery window, tray returns agreements"
                    className="w-full input-field"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowOrderModal(false)}
                    className="px-4 py-2 border border-gray-200 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="btn-primary py-2 px-5">
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Commit Order'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DETAILED PRINTABLE COMMERCIAL INVOICE VIEW */}
      <AnimatePresence>
        {invoiceOrder && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-gray-100 flex flex-col p-8 font-sans"
            >
              {/* Controls */}
              <div className="flex justify-end gap-2 mb-6 border-b border-gray-100 pb-3 no-print">
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 border border-emerald-200 hover:bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Corporate Invoice
                </button>
                <button
                  onClick={() => setInvoiceOrder(null)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Printable Area content */}
              <div className="space-y-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-bold text-emerald-700 tracking-tight flex items-center gap-2">
                      <ShoppingCart className="w-6 h-6 text-emerald-600" />
                      PoultryERP Suite
                    </h2>
                    <p className="text-xs text-gray-500">Commercial Livestock Operations SaaS</p>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-black text-gray-900 font-mono">
                      INV-{invoiceOrder.id.slice(-6).toUpperCase()}
                    </div>
                    <p className="text-xs text-gray-500">Date: {formatDate(invoiceOrder.date)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 py-4 border-y border-gray-100 text-sm">
                  <div>
                    <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Invoiced Client:</p>
                    <p className="font-bold text-gray-800 mt-1">{invoiceOrder.customerName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Farming Trade Details:</p>
                    <p className="mt-1 text-gray-600">
                      Product Segment:{' '}
                      <span className="font-bold text-gray-800">{invoiceOrder.type === 'EGGS' ? 'Eggs' : 'Live Birds'}</span>
                    </p>
                    <p className="text-gray-600">
                      Payment Terms:{' '}
                      <span
                        className={`font-black ${invoiceOrder.status === 'PAID' ? 'text-emerald-600' : 'text-amber-600'}`}
                      >
                        {invoiceOrder.status}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Dynamic Line items table */}
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-xs font-bold text-gray-400 uppercase">
                      <th className="py-2.5">Line Description</th>
                      <th className="py-2.5 text-center">Invoiced Qty</th>
                      <th className="py-2.5 text-right">Unit Price ($)</th>
                      <th className="py-2.5 text-right">Aggregate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {invoiceOrder.saleItems?.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 font-semibold text-gray-900">{item.description}</td>
                        <td className="py-3 text-center">{item.quantity}</td>
                        <td className="py-3 text-right">{formatCurrency(item.unitPrice)}</td>
                        <td className="py-3 text-right font-bold text-gray-950">{formatCurrency(item.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Subtotals and totals alignment */}
                <div className="border-t border-gray-200 pt-4 flex flex-col items-end text-sm space-y-1.5">
                  <div className="flex justify-between w-64">
                    <span className="text-gray-500">Gross Total:</span>
                    <span className="font-bold text-gray-900">{formatCurrency(invoiceOrder.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between w-64 border-t border-gray-100 pt-1.5">
                    <span className="text-gray-500">Settled Cash:</span>
                    <span className="font-bold text-emerald-700">{formatCurrency(invoiceOrder.paidAmount)}</span>
                  </div>
                  <div className="flex justify-between w-64 text-base font-black border-t border-gray-200 pt-2 text-gray-900">
                    <span>Arrears / Due:</span>
                    <span className={invoiceOrder.totalAmount - invoiceOrder.paidAmount > 0 ? 'text-red-600' : 'text-emerald-700'}>
                      {formatCurrency(invoiceOrder.totalAmount - invoiceOrder.paidAmount)}
                    </span>
                  </div>
                </div>

                {invoiceOrder.notes && (
                  <div className="bg-stone-50 border border-stone-100 rounded-xl p-4 text-xs text-stone-600">
                    <p className="font-bold mb-1">Corporate Notes / Settlement Terms:</p>
                    <p>{invoiceOrder.notes}</p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
