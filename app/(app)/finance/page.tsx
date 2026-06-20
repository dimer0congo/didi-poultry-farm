'use client'

import { useEffect, useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Scale,
  Download,
  Loader2,
  RefreshCw,
  Search,
  Calendar,
  Layers,
  Sparkles,
  ArrowDownLeft,
  ArrowUpRight,
  Filter,
  X,
  PieChart,
  Grid,
  TrendingUp as ProfitIcon,
  ChevronsUpDown,
  BookOpen,
  HelpCircle,
  Briefcase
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

interface FinancialRecord {
  id: string
  date: string
  category: string
  description: string
  amount: number
  createdAt: string
}

type SubPage = 'overview' | 'income' | 'expense' | 'analytics'

export default function FinancePage() {
  const [expenses, setExpenses] = useState<FinancialRecord[]>([])
  const [incomes, setIncomes] = useState<FinancialRecord[]>([])
  const [metrics, setMetrics] = useState({ totalEggs: 0, costPerEgg: 0 })
  const [loading, setLoading] = useState(true)
  const [activeSubPage, setActiveSubPage] = useState<SubPage>('overview')

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [minAmount, setMinAmount] = useState('')
  const [maxAmount, setMaxAmount] = useState('')
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc')
  const [showFilters, setShowFilters] = useState(false)

  // Modals
  const [showTxModal, setShowTxModal] = useState<null | 'income' | 'expense'>(null)

  // Form State
  const [formCategory, setFormCategory] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formAmount, setFormAmount] = useState('')
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0])
  const [submitting, setSubmitting] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/finance')
      const data = await res.json()
      if (res.ok) {
        setExpenses(data.expenses)
        setIncomes(data.incomes)
        setMetrics(data.metrics)
      } else {
        toast.error(data.error || 'Failed to load finance data')
      }
    } catch {
      toast.error('Connection error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Auto-set category choices when modal type changes
  useEffect(() => {
    if (showTxModal === 'expense') {
      setFormCategory('FEED')
    } else if (showTxModal === 'income') {
      setFormCategory('EGG_SALES')
    }
  }, [showTxModal])

  const handleTxSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formCategory || !formDescription || !formAmount || !formDate) {
      toast.error('Required fields are missing')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: showTxModal,
          category: formCategory,
          description: formDescription,
          amount: formAmount,
          date: formDate,
        }),
      })

      const data = await res.json()
      if (res.ok) {
        toast.success(`${showTxModal === 'income' ? 'Income' : 'Expense'} logged successfully`)
        setShowTxModal(null)
        setFormDescription('')
        setFormAmount('')
        fetchData()
      } else {
        toast.error(data.error || 'Failed to save log')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSubmitting(false)
    }
  }

  // Export CSV Helper
  const exportToCSV = () => {
    const combined = [
      ...incomes.map((i) => ({ type: 'Income', ...i })),
      ...expenses.map((e) => ({ type: 'Expense', ...e })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    if (combined.length === 0) {
      toast.error('No data to export')
      return
    }

    const headers = ['Type', 'Date', 'Category', 'Description', 'Amount']
    const rows = combined.map((r) => [
      r.type,
      new Date(r.date).toLocaleDateString(),
      r.category,
      r.description.replace(/,/g, ' '),
      r.amount,
    ])

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `financial_report_${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Calculate quick sums
  const totalIncome = useMemo(() => incomes.reduce((sum, i) => sum + i.amount, 0), [incomes])
  const totalExpense = useMemo(() => expenses.reduce((sum, e) => sum + e.amount, 0), [expenses])
  const netProfit = totalIncome - totalExpense
  const profitMargin = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0

  // Chart data: P&L over dates
  const plChartData = useMemo(() => {
    const plMap: Record<string, { date: string; income: number; expense: number }> = {}
    incomes.forEach((i) => {
      const key = i.date.split('T')[0]
      if (!plMap[key]) plMap[key] = { date: key, income: 0, expense: 0 }
      plMap[key].income += i.amount
    })
    expenses.forEach((e) => {
      const key = e.date.split('T')[0]
      if (!plMap[key]) plMap[key] = { date: key, income: 0, expense: 0 }
      plMap[key].expense += e.amount
    })

    return Object.values(plMap)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-15) // last 15 active transaction days
  }, [incomes, expenses])

  // Analytics Category Breakdown
  const expenseBreakdown = useMemo(() => {
    const map: Record<string, number> = {}
    expenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + e.amount
    })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [expenses])

  const incomeBreakdown = useMemo(() => {
    const map: Record<string, number> = {}
    incomes.forEach((i) => {
      map[i.category] = (map[i.category] || 0) + i.amount
    })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [incomes])

  // Get all unique categories for current list filtering
  const allCategories = useMemo(() => {
    const set = new Set<string>()
    if (activeSubPage === 'income') {
      incomes.forEach((i) => set.add(i.category))
    } else if (activeSubPage === 'expense') {
      expenses.forEach((e) => set.add(e.category))
    }
    return Array.from(set)
  }, [incomes, expenses, activeSubPage])

  // Clear Filters
  const clearFilters = () => {
    setSearchQuery('')
    setSelectedCategory('ALL')
    setStartDate('')
    setEndDate('')
    setMinAmount('')
    setMaxAmount('')
    setSortBy('date-desc')
  }

  // Filtered & Sorted Records
  const filteredRecords = useMemo(() => {
    const records =
      activeSubPage === 'income'
        ? incomes.map((i) => ({ ...i, type: 'INCOME' as const }))
        : activeSubPage === 'expense'
        ? expenses.map((e) => ({ ...e, type: 'EXPENSE' as const }))
        : []

    return records
      .filter((r) => {
        // Search filter
        const matchSearch =
          r.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
          r.category.toLowerCase().includes(searchQuery.toLowerCase())

        // Category filter
        const matchCategory = selectedCategory === 'ALL' || r.category === selectedCategory

        // Date filter
        const rDate = new Date(r.date.split('T')[0]).getTime()
        const matchStart = !startDate ? true : rDate >= new Date(startDate).getTime()
        const matchEnd = !endDate ? true : rDate <= new Date(endDate).getTime()

        // Amount filter
        const matchMin = !minAmount ? true : r.amount >= parseFloat(minAmount)
        const matchMax = !maxAmount ? true : r.amount <= parseFloat(maxAmount)

        return matchSearch && matchCategory && matchStart && matchEnd && matchMin && matchMax
      })
      .sort((a, b) => {
        if (sortBy === 'date-desc') return new Date(b.date).getTime() - new Date(a.date).getTime()
        if (sortBy === 'date-asc') return new Date(a.date).getTime() - new Date(b.date).getTime()
        if (sortBy === 'amount-desc') return b.amount - a.amount
        if (sortBy === 'amount-asc') return a.amount - b.amount
        return 0
      })
  }, [incomes, expenses, activeSubPage, searchQuery, selectedCategory, startDate, endDate, minAmount, maxAmount, sortBy])

  // Get active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (searchQuery) count++
    if (selectedCategory !== 'ALL') count++
    if (startDate) count++
    if (endDate) count++
    if (minAmount) count++
    if (maxAmount) count++
    return count
  }, [searchQuery, selectedCategory, startDate, endDate, minAmount, maxAmount])

  // Recent transactions for Overview
  const recentTransactions = useMemo(() => {
    const combined = [
      ...incomes.map((i) => ({ type: 'INCOME' as const, ...i })),
      ...expenses.map((e) => ({ type: 'EXPENSE' as const, ...e })),
    ]
    return combined.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5)
  }, [incomes, expenses])

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner Row */}
      <div className="bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 rounded-2xl p-6 md:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 pointer-events-none transform translate-x-12 -translate-y-6">
          <DollarSign className="w-96 h-96" />
        </div>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 relative z-10">
          <div>
            <span className="bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider backdrop-blur-xs">
              Financial Suite
            </span>
            <h2 className="text-3xl font-bold mt-2 tracking-tight">Poultry Ledger & Analytics</h2>
            <p className="text-emerald-50/90 text-sm mt-1 max-w-xl">
              Track egg revenue, bird sales, feed investments, and veterinary overhead to maintain optimal farm profitability.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={exportToCSV}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold rounded-xl border border-white/20 transition-all flex items-center gap-2 backdrop-blur-xs"
            >
              <Download className="w-4 h-4" />
              Export Records
            </button>
            <button
              onClick={() => setShowTxModal('expense')}
              className="px-4 py-2.5 bg-red-500/20 hover:bg-red-500/35 text-red-100 text-sm font-semibold rounded-xl border border-red-400/20 transition-all flex items-center gap-2"
            >
              <ArrowUpRight className="w-4 h-4 text-red-300" />
              Log Expense
            </button>
            <button
              onClick={() => setShowTxModal('income')}
              className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-white text-sm font-semibold rounded-xl transition-all shadow-md flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Log Income
            </button>
          </div>
        </div>
      </div>

      {/* Sub Pages / Tabs Navigation */}
      <div className="border-b border-gray-200 bg-white px-4 rounded-xl shadow-xs flex items-center justify-between">
        <div className="flex space-x-1 md:space-x-2 py-2 overflow-x-auto">
          {[
            { id: 'overview', label: 'Overview', icon: Grid },
            { id: 'income', label: 'Income Ledger', icon: ArrowDownLeft },
            { id: 'expense', label: 'Expense Ledger', icon: ArrowUpRight },
            { id: 'analytics', label: 'Financial Analytics', icon: PieChart },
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
          title="Refresh ledger"
          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-semibold"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          <span className="hidden sm:inline">Sync Data</span>
        </button>
      </div>

      {/* OVERVIEW SUB PAGE */}
      {activeSubPage === 'overview' && (
        <div className="space-y-6">
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs flex items-center justify-between hover:shadow-md transition-shadow">
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Income</p>
                <p className="text-2xl font-extrabold text-gray-900">{formatCurrency(totalIncome)}</p>
                <span className="text-xs text-emerald-600 font-semibold flex items-center gap-0.5">
                  <TrendingUp className="w-3.5 h-3.5" /> Gross Cash In
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
                <ArrowDownLeft className="w-6 h-6 text-emerald-600" />
              </div>
            </div>

            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs flex items-center justify-between hover:shadow-md transition-shadow">
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Expenses</p>
                <p className="text-2xl font-extrabold text-gray-900">{formatCurrency(totalExpense)}</p>
                <span className="text-xs text-red-500 font-semibold flex items-center gap-0.5">
                  <TrendingDown className="w-3.5 h-3.5" /> Operations Cost
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center">
                <ArrowUpRight className="w-6 h-6 text-red-600" />
              </div>
            </div>

            <div className={`bg-white rounded-xl p-5 border border-gray-100 shadow-xs flex items-center justify-between hover:shadow-md transition-shadow`}>
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Net Profit & Margin</p>
                <p className={`text-2xl font-extrabold ${netProfit >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                  {formatCurrency(netProfit)}
                </p>
                <span className={`text-xs font-semibold ${netProfit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                  {profitMargin.toFixed(1)}% margin ratio
                </span>
              </div>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${netProfit >= 0 ? 'bg-emerald-100/70' : 'bg-red-100/70'}`}>
                <DollarSign className={`w-6 h-6 ${netProfit >= 0 ? 'text-emerald-700' : 'text-red-700'}`} />
              </div>
            </div>

            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs flex items-center justify-between hover:shadow-md transition-shadow">
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Production Cost</p>
                <p className="text-2xl font-extrabold text-gray-900">{formatCurrency(metrics.costPerEgg)}</p>
                <span className="text-xs text-indigo-600 font-semibold">
                  Avg cost per egg produced
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center">
                <Scale className="w-6 h-6 text-indigo-600" />
              </div>
            </div>
          </div>

          {/* Chart & Quick summary row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Visual Trend Chart */}
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs lg:col-span-2">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Cash Flow Analytics</h3>
                  <p className="text-xs text-gray-400">Income vs. Expenses across active ledger days</p>
                </div>
                <div className="flex items-center gap-4 text-xs font-semibold">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    <span className="text-gray-500">Income</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                    <span className="text-gray-500">Expense</span>
                  </div>
                </div>
              </div>
              
              <div className="h-72">
                {plChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={plChartData}>
                      <defs>
                        <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#ef4444" stopOpacity={0.15} />
                          <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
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
                        dataKey="income"
                        stroke="#10b981"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorIncome)"
                        name="Income"
                      />
                      <Area
                        type="monotone"
                        dataKey="expense"
                        stroke="#ef4444"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorExpense)"
                        name="Expense"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400">
                    <TrendingUp className="w-12 h-12 text-gray-200 mb-2" />
                    <span>Insufficient transaction history to chart trend lines</span>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Bookings Panel */}
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-bold text-gray-900 text-base">Recent Postings</h3>
                    <p className="text-xs text-gray-400">Latest 5 audited ledger entries</p>
                  </div>
                  <BookOpen className="w-5 h-5 text-gray-400" />
                </div>

                <div className="space-y-3.5">
                  {recentTransactions.length === 0 ? (
                    <div className="text-center py-10 text-gray-400">
                      <span>No transactions filed yet.</span>
                    </div>
                  ) : (
                    recentTransactions.map((r) => (
                      <div key={r.id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-100/50 hover:bg-gray-100/30 transition-colors">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                            r.type === 'INCOME' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                          }`}>
                            {r.type === 'INCOME' ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-gray-800 truncate">{r.description}</p>
                            <p className="text-[10px] text-gray-400 flex items-center gap-1 font-semibold">
                              <span className="font-mono bg-white border px-1.5 py-0.2 rounded text-[9px]">{r.category}</span>
                              • {formatDate(r.date)}
                            </p>
                          </div>
                        </div>
                        <div className={`text-right text-xs font-bold shrink-0 ${
                          r.type === 'INCOME' ? 'text-emerald-700' : 'text-red-600'
                        }`}>
                          {r.type === 'INCOME' ? '+' : '-'}{formatCurrency(r.amount)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 mt-4 flex items-center justify-between text-xs">
                <span className="text-gray-400">Showing main ledger actions</span>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setActiveSubPage('income')} 
                    className="text-emerald-600 font-bold hover:underline"
                  >
                    View Incomes
                  </button>
                  <span className="text-gray-200">|</span>
                  <button 
                    onClick={() => setActiveSubPage('expense')} 
                    className="text-red-500 font-bold hover:underline"
                  >
                    View Expenses
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INCOME OR EXPENSE LEDGER SUB PAGE */}
      {(activeSubPage === 'income' || activeSubPage === 'expense') && (
        <div className="space-y-6">
          {/* Main search and high-capacity filters */}
          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row gap-3">
              {/* Upgraded search input with dynamic styling */}
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${activeSubPage === 'income' ? 'income' : 'expense'} by category, description or keyword...`}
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

              {/* Action buttons */}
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
                    className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 transition-all flex items-center gap-1.5"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Advanced Filters Drawer/Panel */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="pt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    {/* Category Selector */}
                    <div>
                      <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1 block">Category</label>
                      <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="w-full input-field py-2 bg-gray-50 border-gray-200 rounded-lg text-xs"
                      >
                        <option value="ALL">All Categories</option>
                        {allCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Date Filters */}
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

                    {/* Sorting options */}
                    <div>
                      <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1 block">Sort By</label>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        className="w-full input-field py-2 bg-gray-50 border-gray-200 rounded-lg text-xs"
                      >
                        <option value="date-desc">Newest Date First</option>
                        <option value="date-asc">Oldest Date First</option>
                        <option value="amount-desc">Highest Amount First</option>
                        <option value="amount-asc">Lowest Amount First</option>
                      </select>
                    </div>

                    {/* Amount Range */}
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1 block">Amount Bounds ($)</label>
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

          {/* Ledger Table Section */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-xs overflow-hidden">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-gray-500">
                <Loader2 className="w-10 h-10 animate-spin text-emerald-600 mb-2" />
                <span className="font-semibold text-sm">Syncing with ledger database...</span>
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="text-center py-24 text-gray-400 max-w-md mx-auto space-y-4">
                <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center mx-auto border border-gray-100">
                  <Search className="w-7 h-7 text-gray-300" />
                </div>
                <div>
                  <p className="text-base font-bold text-gray-700">No matching entries</p>
                  <p className="text-xs text-gray-400 mt-1">
                    We couldn't find any financial transaction match your search queries or filter constraints. Try adjusting your parameters.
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
                {/* Table Header Details */}
                <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 flex items-center justify-between text-xs font-bold text-gray-500">
                  <span>SHOWING {filteredRecords.length} POSTED AUDIT(S)</span>
                  <span className="text-emerald-700 font-extrabold uppercase">
                    Sum Total: {formatCurrency(filteredRecords.reduce((s, r) => s + r.amount, 0))}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        <th className="py-4 px-6">Posting Date</th>
                        <th className="py-4 px-6">Ledger Account</th>
                        <th className="py-4 px-6">Category</th>
                        <th className="py-4 px-6">Description / Memo</th>
                        <th className="py-4 px-6 text-right">Debit / Credit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                      {filteredRecords.map((r) => (
                        <tr key={r.id} className="hover:bg-gray-50/30 transition-colors">
                          <td className="py-4 px-6 font-semibold text-gray-950 whitespace-nowrap">
                            {formatDate(r.date)}
                          </td>
                          <td className="py-4 px-6">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[9px] font-extrabold tracking-wider ${
                                r.type === 'INCOME'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                  : 'bg-red-50 text-red-700 border border-red-100'
                              }`}
                            >
                              {r.type}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <span className="font-mono text-xs text-gray-600 bg-gray-100 border px-2 py-0.5 rounded-md">
                              {r.category}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-gray-500 max-w-xs truncate" title={r.description}>
                            {r.description}
                          </td>
                          <td
                            className={`py-4 px-6 text-right font-bold text-base ${
                              r.type === 'INCOME' ? 'text-emerald-700' : 'text-red-600'
                            }`}
                          >
                            {r.type === 'INCOME' ? '+' : '-'}{formatCurrency(r.amount)}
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

      {/* ANALYTICS SUB PAGE */}
      {activeSubPage === 'analytics' && (
        <div className="space-y-6 animate-fade-in">
          {/* Top Analytical Highlights */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Profit Margins</h4>
              <p className="text-2xl font-black text-gray-900">{profitMargin.toFixed(1)}%</p>
              <div className="w-full bg-gray-100 h-2 rounded-full mt-3 overflow-hidden">
                <div 
                  className="bg-emerald-500 h-full rounded-full" 
                  style={{ width: `${Math.min(Math.max(profitMargin, 0), 100)}%` }}
                ></div>
              </div>
              <p className="text-[10px] text-gray-400 mt-2">Percentage of revenue kept as pure net operational profit.</p>
            </div>

            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Expense-to-Income</h4>
              <p className="text-2xl font-black text-gray-900">
                {totalIncome > 0 ? ((totalExpense / totalIncome) * 100).toFixed(1) : '0.0'}%
              </p>
              <div className="w-full bg-gray-100 h-2 rounded-full mt-3 overflow-hidden">
                <div 
                  className="bg-red-500 h-full rounded-full" 
                  style={{ width: `${Math.min(totalIncome > 0 ? (totalExpense / totalIncome) * 100 : 0, 100)}%` }}
                ></div>
              </div>
              <p className="text-[10px] text-gray-400 mt-2">Operational efficiency overhead. Lower rates indicate higher efficiency.</p>
            </div>

            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Average Postings</h4>
              <div className="flex justify-between items-center mt-2">
                <div>
                  <p className="text-sm font-semibold text-gray-400">Avg Inflow</p>
                  <p className="text-lg font-bold text-emerald-700">
                    {incomes.length > 0 ? formatCurrency(totalIncome / incomes.length) : '$0.00'}
                  </p>
                </div>
                <div className="border-l border-gray-100 pl-4">
                  <p className="text-sm font-semibold text-gray-400">Avg Outflow</p>
                  <p className="text-lg font-bold text-red-600">
                    {expenses.length > 0 ? formatCurrency(totalExpense / expenses.length) : '$0.00'}
                  </p>
                </div>
              </div>
              <p className="text-[10px] text-gray-400 mt-3">Mean ticket sizes computed across recorded history.</p>
            </div>
          </div>

          {/* Breakdown Section with charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Expense Distribution */}
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <TrendingDown className="w-5 h-5 text-red-500" />
                <div>
                  <h3 className="font-bold text-gray-900 text-sm">Expenses Distribution</h3>
                  <p className="text-xs text-gray-400">Category breakdown of cash outflows</p>
                </div>
              </div>

              {expenseBreakdown.length > 0 ? (
                <div className="space-y-4">
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={expenseBreakdown} layout="vertical" margin={{ left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                        <XAxis type="number" tick={{ fontSize: 10 }} />
                        <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} />
                        <Tooltip formatter={(value) => [`$${value}`, 'Amount']} />
                        <Bar dataKey="value" fill="#ef4444" radius={[0, 4, 4, 0]}>
                          {expenseBreakdown.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#ef4444' : '#f87171'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Table lists */}
                  <div className="space-y-2 pt-2 border-t border-gray-100">
                    {expenseBreakdown.map((item) => (
                      <div key={item.name} className="flex justify-between items-center text-xs">
                        <span className="font-mono text-gray-500 font-semibold">{item.name}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-gray-400">
                            {totalExpense > 0 ? ((item.value / totalExpense) * 100).toFixed(1) : 0}%
                          </span>
                          <span className="font-bold text-gray-800">{formatCurrency(item.value)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-16 text-gray-400">
                  <span>No recorded expense metrics available</span>
                </div>
              )}
            </div>

            {/* Income Distribution */}
            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="font-bold text-gray-900 text-sm">Revenue Inflows</h3>
                  <p className="text-xs text-gray-400">Category breakdown of incoming cash</p>
                </div>
              </div>

              {incomeBreakdown.length > 0 ? (
                <div className="space-y-4">
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={incomeBreakdown} layout="vertical" margin={{ left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                        <XAxis type="number" tick={{ fontSize: 10 }} />
                        <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} />
                        <Tooltip formatter={(value) => [`$${value}`, 'Amount']} />
                        <Bar dataKey="value" fill="#10b981" radius={[0, 4, 4, 0]}>
                          {incomeBreakdown.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#10b981' : '#34d399'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Table lists */}
                  <div className="space-y-2 pt-2 border-t border-gray-100">
                    {incomeBreakdown.map((item) => (
                      <div key={item.name} className="flex justify-between items-center text-xs">
                        <span className="font-mono text-gray-500 font-semibold">{item.name}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-gray-400">
                            {totalIncome > 0 ? ((item.value / totalIncome) * 100).toFixed(1) : 0}%
                          </span>
                          <span className="font-bold text-gray-800">{formatCurrency(item.value)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-16 text-gray-400">
                  <span>No recorded income metrics available</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TRANSACTION MODAL */}
      <AnimatePresence>
        {showTxModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-gray-100"
            >
              <div className="px-6 py-4.5 border-b border-gray-100 flex items-center justify-between bg-stone-50">
                <h3 className="font-extrabold text-gray-900 flex items-center gap-2 text-base">
                  <DollarSign className={`w-5 h-5 ${showTxModal === 'income' ? 'text-emerald-600' : 'text-red-500'}`} />
                  {showTxModal === 'income' ? 'Record Income Inflow' : 'Record Expense Outflow'}
                </h3>
                <button
                  onClick={() => setShowTxModal(null)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleTxSubmit} className="p-6 space-y-4">
                <div>
                  <label className="label">Category Segment</label>
                  {showTxModal === 'expense' ? (
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full input-field"
                      required
                    >
                      <option value="FEED">Feed Purchases</option>
                      <option value="MEDICINE">Medication / Vet Costs</option>
                      <option value="EQUIPMENT">Equipment & Utilities</option>
                      <option value="LABOR">Labor & Wages</option>
                      <option value="UTILITIES">Water, Power, Heat</option>
                      <option value="OTHER">Other Expenses</option>
                    </select>
                  ) : (
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full input-field"
                      required
                    >
                      <option value="EGG_SALES">Egg Sales (Wholesale/Retail)</option>
                      <option value="BIRD_SALES">Live Bird Sales</option>
                      <option value="OTHER">Other Revenue Streams</option>
                    </select>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Amount ($)</label>
                    <input
                      type="number"
                      step="any"
                      value={formAmount}
                      onChange={(e) => setFormAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full input-field"
                      min="0.01"
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Transaction Date</label>
                    <input
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      className="w-full input-field"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Description / Reference Memo</label>
                  <input
                    type="text"
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="e.g. Electric bill for Coop A, Local distributor cash deposit"
                    className="w-full input-field"
                    required
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowTxModal(null)}
                    className="px-4 py-2 border border-gray-200 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="btn-primary py-2 px-5">
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Commit Posting'}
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
