'use client'

import { useFinance } from '../finance-context'
import { useMemo, useState } from 'react'
import { formatCurrency } from '@/lib/utils'
import {
  Printer, ChevronRight, ChevronDown, Download, Share,
  Settings, Building2, Calendar as CalendarIcon, RefreshCw, X, Eye
} from 'lucide-react'
import { toast } from 'sonner'

interface ReportConfig {
  accountingMethod: 'accrual' | 'cash'
  dateRange: 'all' | 'this_month' | 'this_year' | 'last_month' | 'last_year' | 'custom'
  dateFrom: string
  dateTo: string
  hideZeroBalances: boolean
  showCOGS: boolean
  showGrossProfit: boolean
  companyName: string
  reportTitle: string
  orientation: 'portrait' | 'landscape'
  repeatHeader: boolean
}

const defaultConfig: ReportConfig = {
  accountingMethod: 'accrual',
  dateRange: 'all',
  dateFrom: '',
  dateTo: '',
  hideZeroBalances: false,
  showCOGS: true,
  showGrossProfit: true,
  companyName: 'Poultry Farm ERP',
  reportTitle: 'Profit and Loss',
  orientation: 'portrait',
  repeatHeader: true,
}

export default function QuickBooksPage() {
  const { incomes, expenses, loading, exportToExcel } = useFinance()

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    income: true, cogs: true, expenses: true
  })
  const [activeTab, setActiveTab] = useState('pl')
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false)
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false)

  // Live config state — changes apply to report immediately
  const [config, setConfig] = useState<ReportConfig>(defaultConfig)
  // Backup in case the user cancels the customization
  const [backupConfig, setBackupConfig] = useState<ReportConfig>(defaultConfig)

  const toggleSection = (section: string) =>
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }))

  const COGS_CATEGORIES = ['Feed', 'Medicine', 'Medicine & Health', 'Equipment']

  // Filter by date using the applied config
  const filteredIncomes = useMemo(() => {
    if (config.dateRange === 'all') return incomes
    const now = new Date()
    let from: Date, to: Date
    if (config.dateRange === 'this_month') {
      from = new Date(now.getFullYear(), now.getMonth(), 1)
      to = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    } else if (config.dateRange === 'this_year') {
      from = new Date(now.getFullYear(), 0, 1)
      to = new Date(now.getFullYear(), 11, 31)
    } else if (config.dateRange === 'last_month') {
      from = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      to = new Date(now.getFullYear(), now.getMonth(), 0)
    } else if (config.dateRange === 'last_year') {
      from = new Date(now.getFullYear() - 1, 0, 1)
      to = new Date(now.getFullYear() - 1, 11, 31)
    } else {
      from = config.dateFrom ? new Date(config.dateFrom) : new Date(0)
      to = config.dateTo ? new Date(config.dateTo) : new Date()
    }
    return incomes.filter(i => {
      const d = new Date(i.date)
      return d >= from && d <= to
    })
  }, [incomes, config])

  const filteredExpenses = useMemo(() => {
    if (config.dateRange === 'all') return expenses
    const now = new Date()
    let from: Date, to: Date
    if (config.dateRange === 'this_month') {
      from = new Date(now.getFullYear(), now.getMonth(), 1)
      to = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    } else if (config.dateRange === 'this_year') {
      from = new Date(now.getFullYear(), 0, 1)
      to = new Date(now.getFullYear(), 11, 31)
    } else if (config.dateRange === 'last_month') {
      from = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      to = new Date(now.getFullYear(), now.getMonth(), 0)
    } else if (config.dateRange === 'last_year') {
      from = new Date(now.getFullYear() - 1, 0, 1)
      to = new Date(now.getFullYear() - 1, 11, 31)
    } else {
      from = config.dateFrom ? new Date(config.dateFrom) : new Date(0)
      to = config.dateTo ? new Date(config.dateTo) : new Date()
    }
    return expenses.filter(e => {
      const d = new Date(e.date)
      return d >= from && d <= to
    })
  }, [expenses, config])

  const incomeData = useMemo(() => {
    const grouped: Record<string, number> = {}
    let total = 0
    filteredIncomes.forEach(inc => {
      grouped[inc.category] = (grouped[inc.category] || 0) + inc.amount
      total += inc.amount
    })
    const filtered = config.hideZeroBalances
      ? Object.fromEntries(Object.entries(grouped).filter(([, v]) => v !== 0))
      : grouped
    return { grouped: filtered, total }
  }, [filteredIncomes, config.hideZeroBalances])

  const { cogsData, opExData } = useMemo(() => {
    const cogsGrouped: Record<string, number> = {}
    let cogsTotal = 0
    const opExGrouped: Record<string, number> = {}
    let opExTotal = 0
    filteredExpenses.forEach(exp => {
      if (COGS_CATEGORIES.includes(exp.category)) {
        cogsGrouped[exp.category] = (cogsGrouped[exp.category] || 0) + exp.amount
        cogsTotal += exp.amount
      } else {
        opExGrouped[exp.category] = (opExGrouped[exp.category] || 0) + exp.amount
        opExTotal += exp.amount
      }
    })
    const filteredCogs = config.hideZeroBalances
      ? Object.fromEntries(Object.entries(cogsGrouped).filter(([, v]) => v !== 0))
      : cogsGrouped
    const filteredOpEx = config.hideZeroBalances
      ? Object.fromEntries(Object.entries(opExGrouped).filter(([, v]) => v !== 0))
      : opExGrouped
    return {
      cogsData: { grouped: filteredCogs, total: cogsTotal },
      opExData: { grouped: filteredOpEx, total: opExTotal }
    }
  }, [filteredExpenses, config.hideZeroBalances])

  const grossProfit = incomeData.total - cogsData.total
  const netOperatingIncome = grossProfit - opExData.total
  const netIncome = netOperatingIncome

  const getPeriodLabel = () => {
    const map: Record<string, string> = {
      all: 'All Dates', this_month: 'This Month', this_year: 'This Year',
      last_month: 'Last Month', last_year: 'Last Year',
    }
    if (config.dateRange === 'custom' && config.dateFrom && config.dateTo)
      return `${config.dateFrom} – ${config.dateTo}`
    return map[config.dateRange] || 'All Dates'
  }

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${config.companyName} - ${config.reportTitle}`,
          text: 'Check out the latest Profit and Loss report.',
          url: window.location.href,
        })
      } catch { /* cancelled */ }
    } else {
      await navigator.clipboard.writeText(window.location.href)
      toast.success('Link copied to clipboard')
    }
  }

  const applyCustomization = () => {
    setIsCustomizeOpen(false)
    toast.success('Report customized successfully')
  }

  const cancelCustomization = () => {
    setConfig(backupConfig)
    setIsCustomizeOpen(false)
  }

  const resetCustomization = () => {
    setConfig(defaultConfig)
    toast.info('Report reset to defaults')
  }

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-64 gap-4">
        <RefreshCw className="w-8 h-8 animate-spin text-emerald-600" />
        <p className="text-sm font-semibold text-gray-500">Syncing ledgers...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">

      {/* Module Tabs */}
      <div className="flex items-center gap-1 border-b border-gray-200">
        {['pl', 'bs', 'cf'].map(tab => (
          <button key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === tab ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab === 'pl' ? 'Profit and Loss' : tab === 'bs' ? 'Balance Sheet' : 'Cash Flow'}
          </button>
        ))}
      </div>

      {activeTab !== 'pl' ? (
        <div className="bg-white rounded-2xl p-12 border border-gray-200 shadow-sm text-center">
          <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-900">Report coming soon</h3>
          <p className="text-gray-500 mt-2">This statement is currently under development.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 border border-gray-200 overflow-hidden">

          {/* Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gray-50/80 p-5 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center shadow-xs">
                  <CalendarIcon className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Report Period</h3>
                  <select
                    value={config.dateRange}
                    onChange={e => setConfig(c => ({ ...c, dateRange: e.target.value as ReportConfig['dateRange'] }))}
                    className="bg-transparent text-gray-900 font-bold text-sm outline-none cursor-pointer -ml-1"
                  >
                    <option value="all">All Dates (Year-to-Date)</option>
                    <option value="this_month">This Month</option>
                    <option value="this_year">This Year</option>
                    <option value="last_month">Last Month</option>
                    <option value="last_year">Last Year</option>
                    <option value="custom">Custom Range</option>
                  </select>
                </div>
              </div>
              {config.dateRange === 'custom' && (
                <div className="flex items-center gap-2">
                  <input type="date" value={config.dateFrom}
                    onChange={e => setConfig(c => ({ ...c, dateFrom: e.target.value }))}
                    className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-1 focus:ring-emerald-500" />
                  <span className="text-gray-400 text-sm">–</span>
                  <input type="date" value={config.dateTo}
                    onChange={e => setConfig(c => ({ ...c, dateTo: e.target.value }))}
                    className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-1 focus:ring-emerald-500" />
                </div>
              )}
              <div className="h-8 w-px bg-gray-300 hidden sm:block"></div>
              <button className="px-5 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 transition-colors shadow-xs">
                Run Report
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => { 
                  if (!isCustomizeOpen) setBackupConfig(config)
                  setIsCustomizeOpen(!isCustomizeOpen)
                }}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors shadow-xs ${
                  isCustomizeOpen
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                <Settings className="w-4 h-4" /> Customize
              </button>
              <div className="h-6 w-px bg-gray-300 mx-1"></div>
              <button onClick={exportToExcel} className="p-2 bg-white text-gray-700 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors shadow-xs" title="Export to Excel">
                <Download className="w-4 h-4 text-gray-500" />
              </button>
              <button onClick={() => setIsPrintModalOpen(true)} className="p-2 bg-white text-gray-700 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors shadow-xs" title="Print">
                <Printer className="w-4 h-4 text-gray-500" />
              </button>
              <button onClick={handleShare} className="p-2 bg-white text-gray-700 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors shadow-xs" title="Share">
                <Share className="w-4 h-4 text-gray-500" />
              </button>
            </div>
          </div>

          {/* Customize Panel — slides in below toolbar */}
          {isCustomizeOpen && (
            <div className="border-b border-gray-200 bg-gray-50/50 transition-all">
              <div className="p-6">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                      <Settings className="w-4 h-4 text-emerald-600" />
                      Customize Report
                    </h3>
                    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold uppercase tracking-wider">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                      Live Preview Active
                    </span>
                  </div>
                  <button onClick={cancelCustomization} className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

                  {/* General Section */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider border-b border-gray-200 pb-2">General</h4>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">Company Name</label>
                      <input
                        type="text"
                        value={config.companyName}
                        onChange={e => setConfig(c => ({ ...c, companyName: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">Report Title</label>
                      <input
                        type="text"
                        value={config.reportTitle}
                        onChange={e => setConfig(c => ({ ...c, reportTitle: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">Accounting Method</label>
                      <div className="flex gap-2">
                        {(['accrual', 'cash'] as const).map(method => (
                          <button key={method}
                            onClick={() => setConfig(c => ({ ...c, accountingMethod: method }))}
                            className={`flex-1 py-2 text-sm font-semibold rounded-lg border transition-colors ${
                              config.accountingMethod === method
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                            }`}
                          >
                            {method.charAt(0).toUpperCase() + method.slice(1)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Rows / Filtering Section */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider border-b border-gray-200 pb-2">Rows / Columns</h4>
                    <div className="space-y-3">
                      <label className="flex items-center justify-between cursor-pointer group">
                        <div>
                          <p className="text-sm font-semibold text-gray-800 group-hover:text-gray-900">Hide Zero Balances</p>
                          <p className="text-xs text-gray-500">Remove accounts with no transactions</p>
                        </div>
                        <div
                          onClick={() => setConfig(c => ({ ...c, hideZeroBalances: !c.hideZeroBalances }))}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${config.hideZeroBalances ? 'bg-emerald-600' : 'bg-gray-200'}`}
                        >
                          <span className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${config.hideZeroBalances ? 'translate-x-6' : 'translate-x-1'}`} />
                        </div>
                      </label>

                      <label className="flex items-center justify-between cursor-pointer group">
                        <div>
                          <p className="text-sm font-semibold text-gray-800 group-hover:text-gray-900">Show Cost of Goods Sold</p>
                          <p className="text-xs text-gray-500">Display COGS section in the report</p>
                        </div>
                        <div
                          onClick={() => setConfig(c => ({ ...c, showCOGS: !c.showCOGS }))}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${config.showCOGS ? 'bg-emerald-600' : 'bg-gray-200'}`}
                        >
                          <span className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${config.showCOGS ? 'translate-x-6' : 'translate-x-1'}`} />
                        </div>
                      </label>

                      <label className="flex items-center justify-between cursor-pointer group">
                        <div>
                          <p className="text-sm font-semibold text-gray-800 group-hover:text-gray-900">Show Gross Profit Line</p>
                          <p className="text-xs text-gray-500">Display the gross profit subtotal</p>
                        </div>
                        <div
                          onClick={() => setConfig(c => ({ ...c, showGrossProfit: !c.showGrossProfit }))}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${config.showGrossProfit ? 'bg-emerald-600' : 'bg-gray-200'}`}
                        >
                          <span className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${config.showGrossProfit ? 'translate-x-6' : 'translate-x-1'}`} />
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Print & Layout Section */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider border-b border-gray-200 pb-2">Print & Layout</h4>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-700">Orientation</label>
                      <div className="flex gap-2">
                        {(['portrait', 'landscape'] as const).map(o => (
                          <button key={o}
                            onClick={() => setConfig(c => ({ ...c, orientation: o }))}
                            className={`flex-1 py-2 text-sm font-semibold rounded-lg border transition-colors ${
                              config.orientation === o
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                            }`}
                          >
                            {o.charAt(0).toUpperCase() + o.slice(1)}
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="flex items-center justify-between cursor-pointer group">
                      <div>
                        <p className="text-sm font-semibold text-gray-800">Repeat Header on Pages</p>
                        <p className="text-xs text-gray-500">Show company name on every page</p>
                      </div>
                      <div
                        onClick={() => setConfig(c => ({ ...c, repeatHeader: !c.repeatHeader }))}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${config.repeatHeader ? 'bg-emerald-600' : 'bg-gray-200'}`}
                      >
                        <span className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${config.repeatHeader ? 'translate-x-6' : 'translate-x-1'}`} />
                      </div>
                    </label>
                  </div>
                </div>

                {/* Panel Footer */}
                <div className="flex items-center justify-between mt-6 pt-5 border-t border-gray-200">
                  <button onClick={resetCustomization} className="text-sm text-gray-500 hover:text-gray-700 font-medium transition-colors">
                    Reset to defaults
                  </button>
                  <div className="flex gap-3">
                    <button onClick={cancelCustomization} className="px-4 py-2 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors shadow-xs">
                      Cancel
                    </button>
                    <button onClick={applyCustomization} className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors shadow-xs">
                      Apply Changes
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Report Document */}
          <div className="p-8 md:p-12 lg:px-24 bg-white" id="printable-report">

            {/* Letterhead */}
            <div className="flex flex-col items-center justify-center text-center mb-12 relative">
              <div className="absolute left-0 top-0 hidden md:flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg">
                <Building2 className="w-8 h-8" />
              </div>
              <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight uppercase">{config.companyName}</h1>
              <h2 className="text-xl font-medium text-gray-500 mt-1">{config.reportTitle}</h2>
              <p className="text-sm font-semibold text-emerald-600 mt-2 bg-emerald-50 px-3 py-1 rounded-full">{getPeriodLabel()}</p>
              <p className="text-xs text-gray-400 mt-1">Basis: {config.accountingMethod.charAt(0).toUpperCase() + config.accountingMethod.slice(1)}</p>
            </div>

            {/* Ledger */}
            <div className="w-full text-sm">
              <div className="flex justify-between border-b-2 border-gray-300 pb-3 mb-4 font-bold text-gray-400 text-xs tracking-wider uppercase">
                <div className="pl-2">Account</div>
                <div className="w-32 text-right pr-2">Total Amount</div>
              </div>

              {/* INCOME */}
              <div className="mb-6">
                <button onClick={() => toggleSection('income')} className="flex items-center gap-2 font-bold text-gray-900 hover:bg-gray-50 w-full text-left py-2 px-2 rounded-lg transition-colors group">
                  <div className="p-1 rounded-md bg-gray-100 group-hover:bg-gray-200 transition-colors">
                    {expandedSections.income ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                  </div>
                  <span className="text-base tracking-tight">Income</span>
                </button>
                {expandedSections.income && (
                  <div className="pl-10 pr-2 mt-2 space-y-1">
                    {Object.entries(incomeData.grouped).length > 0 ? (
                      Object.entries(incomeData.grouped).map(([category, amount]) => (
                        <div key={category} className="flex justify-between items-center py-2 px-3 rounded-lg hover:bg-gray-50 transition-colors group cursor-default">
                          <div className="text-gray-600 font-medium group-hover:text-gray-900 transition-colors">{category}</div>
                          <div className="text-gray-900 font-semibold tabular-nums w-32 text-right">{formatCurrency(amount)}</div>
                        </div>
                      ))
                    ) : (
                      <div className="flex justify-between py-2 px-3">
                        <div className="text-gray-400 italic">No income in this period</div>
                        <div className="text-gray-400 w-32 text-right tabular-nums">{formatCurrency(0)}</div>
                      </div>
                    )}
                  </div>
                )}
                <div className="flex justify-between items-center py-3 px-4 mt-3 border-t border-gray-200 bg-gray-50 rounded-lg">
                  <div className="font-bold text-gray-900 text-sm">Total Income</div>
                  <div className="font-bold text-gray-900 tabular-nums w-32 text-right text-base">{formatCurrency(incomeData.total)}</div>
                </div>
              </div>

              {/* COGS */}
              {config.showCOGS && (
                <div className="mb-6">
                  <button onClick={() => toggleSection('cogs')} className="flex items-center gap-2 font-bold text-gray-900 hover:bg-gray-50 w-full text-left py-2 px-2 rounded-lg transition-colors group">
                    <div className="p-1 rounded-md bg-gray-100 group-hover:bg-gray-200 transition-colors">
                      {expandedSections.cogs ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                    </div>
                    <span className="text-base tracking-tight">Cost of Goods Sold</span>
                  </button>
                  {expandedSections.cogs && (
                    <div className="pl-10 pr-2 mt-2 space-y-1">
                      {Object.entries(cogsData.grouped).length > 0 ? (
                        Object.entries(cogsData.grouped).map(([category, amount]) => (
                          <div key={category} className="flex justify-between items-center py-2 px-3 rounded-lg hover:bg-gray-50 transition-colors group cursor-default">
                            <div className="text-gray-600 font-medium group-hover:text-gray-900 transition-colors">{category}</div>
                            <div className="text-gray-900 font-semibold tabular-nums w-32 text-right">{formatCurrency(amount)}</div>
                          </div>
                        ))
                      ) : (
                        <div className="flex justify-between py-2 px-3">
                          <div className="text-gray-400 italic">No COGS in this period</div>
                          <div className="text-gray-400 w-32 text-right tabular-nums">{formatCurrency(0)}</div>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex justify-between items-center py-3 px-4 mt-3 border-t border-gray-200 bg-gray-50 rounded-lg">
                    <div className="font-bold text-gray-900 text-sm">Total Cost of Goods Sold</div>
                    <div className="font-bold text-gray-900 tabular-nums w-32 text-right text-base">{formatCurrency(cogsData.total)}</div>
                  </div>
                </div>
              )}

              {/* GROSS PROFIT */}
              {config.showCOGS && config.showGrossProfit && (
                <div className="flex justify-between items-center py-4 px-4 mt-6 mb-8 border-y-2 border-gray-200 bg-emerald-50/50">
                  <div className="font-extrabold text-emerald-900 tracking-tight uppercase text-sm">Gross Profit</div>
                  <div className="font-extrabold text-emerald-700 tabular-nums w-32 text-right text-lg">{formatCurrency(grossProfit)}</div>
                </div>
              )}

              {/* EXPENSES */}
              <div className="mb-6">
                <button onClick={() => toggleSection('expenses')} className="flex items-center gap-2 font-bold text-gray-900 hover:bg-gray-50 w-full text-left py-2 px-2 rounded-lg transition-colors group">
                  <div className="p-1 rounded-md bg-gray-100 group-hover:bg-gray-200 transition-colors">
                    {expandedSections.expenses ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                  </div>
                  <span className="text-base tracking-tight">Expenses</span>
                </button>
                {expandedSections.expenses && (
                  <div className="pl-10 pr-2 mt-2 space-y-1">
                    {Object.entries(opExData.grouped).length > 0 ? (
                      Object.entries(opExData.grouped).map(([category, amount]) => (
                        <div key={category} className="flex justify-between items-center py-2 px-3 rounded-lg hover:bg-gray-50 transition-colors group cursor-default">
                          <div className="text-gray-600 font-medium group-hover:text-gray-900 transition-colors">{category}</div>
                          <div className="text-gray-900 font-semibold tabular-nums w-32 text-right">{formatCurrency(amount)}</div>
                        </div>
                      ))
                    ) : (
                      <div className="flex justify-between py-2 px-3">
                        <div className="text-gray-400 italic">No operating expenses in this period</div>
                        <div className="text-gray-400 w-32 text-right tabular-nums">{formatCurrency(0)}</div>
                      </div>
                    )}
                  </div>
                )}
                <div className="flex justify-between items-center py-3 px-4 mt-3 border-t border-gray-200 bg-gray-50 rounded-lg">
                  <div className="font-bold text-gray-900 text-sm">Total Expenses</div>
                  <div className="font-bold text-gray-900 tabular-nums w-32 text-right text-base">{formatCurrency(opExData.total)}</div>
                </div>
              </div>

              {/* NET OPERATING INCOME */}
              <div className="flex justify-between items-center py-3 px-4 mt-6 border-t border-gray-200 bg-gray-50 rounded-lg">
                <div className="font-bold text-gray-700 text-sm tracking-tight uppercase">Net Operating Income</div>
                <div className="font-bold text-gray-900 tabular-nums w-32 text-right text-base">{formatCurrency(netOperatingIncome)}</div>
              </div>

              {/* NET INCOME */}
              <div className="flex justify-between items-center py-5 px-4 mt-4 border-t border-gray-900 border-b-[3px]">
                <div className="font-black text-gray-900 tracking-tight uppercase text-lg">Net Income</div>
                <div className={`font-black tabular-nums w-40 text-right text-2xl ${netIncome >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {formatCurrency(netIncome)}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-16 pt-6 border-t border-gray-100 flex flex-col md:flex-row justify-between items-center text-xs text-gray-400 font-medium">
              <p>Basis: {config.accountingMethod.charAt(0).toUpperCase() + config.accountingMethod.slice(1)}</p>
              <p>Generated {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} at {new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}</p>
            </div>
          </div>
        </div>
      )}

      {/* Print Modal */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                  <Printer className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Pre-Print Checklist</h3>
                  <p className="text-xs text-gray-500">Verify your data before generating a financial report</p>
                </div>
              </div>
              <button onClick={() => setIsPrintModalOpen(false)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto max-h-[65vh] p-6 space-y-6">
              {[
                {
                  n: 1, title: 'Verify Data and Setup', items: [
                    { h: 'Set your Accounting Method', b: <>Confirm if your business uses Cash or Accrual accounting. Check via <span className="font-mono bg-gray-100 px-1 rounded text-xs">Settings ⚙ › Account and Settings › Advanced › Accounting</span></> },
                    { h: 'Reconcile Accounts', b: 'Ensure bank and credit card statements match your QuickBooks registers through the end of the period.' },
                    { h: 'Review for Errors', b: 'Run a P&L and Balance Sheet. Look for uncategorized expenses, duplicated transactions, or negative balances.' },
                  ]
                },
                {
                  n: 2, title: 'Customize the Report', items: [
                    { h: 'Double-Check Date Ranges', b: 'Ensure the "From" and "To" dates are accurate for your intended reporting period.' },
                    { h: 'Filter Unwanted Data', b: 'Customize the report to exclude zero-balance accounts so the statement is clean and easy to read.' },
                  ]
                },
                {
                  n: 3, title: 'Adjust Print & Layout Settings', items: [
                    { h: 'Review Layout', b: <>Select the Export/Print dropdown and click <em>Print/Save as PDF</em> to review.</> },
                    { h: 'Optimize Formatting', b: <>Choose Portrait or Landscape orientation. Enable <em>Smart page break</em> and <em>Repeat header</em> so your company name appears on every page.</> },
                  ]
                },
              ].map(section => (
                <div key={section.n}>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 rounded-md bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">{section.n}</div>
                    <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider">{section.title}</h4>
                  </div>
                  <div className="pl-8 space-y-3">
                    {section.items.map((item, i) => (
                      <div key={i} className="flex gap-3 items-start">
                        <div className="mt-1 w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800">{item.h}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{item.b}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  {section.n < 3 && <div className="border-t border-gray-100 mt-5"></div>}
                </div>
              ))}

              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <svg className="w-4 h-4 text-amber-500 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                  <h4 className="text-sm font-bold text-amber-800">Best Practice: Save as PDF First</h4>
                </div>
                <p className="text-xs text-amber-700 pl-6">Export to <strong>PDF or Excel first</strong> — rather than printing directly from the browser — to prevent common formatting and margin issues.</p>
              </div>
            </div>

            <div className="p-5 bg-gray-50 border-t border-gray-100 flex items-center justify-between rounded-b-2xl">
              <button onClick={() => { setIsPrintModalOpen(false); exportToExcel() }}
                className="px-4 py-2 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors shadow-xs flex items-center gap-2">
                <Download className="w-4 h-4" /> Save as Excel First
              </button>
              <div className="flex gap-3">
                <button onClick={() => setIsPrintModalOpen(false)} className="px-4 py-2 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors shadow-xs">
                  Cancel
                </button>
                <button onClick={() => { setIsPrintModalOpen(false); setTimeout(() => window.print(), 100) }}
                  className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 border border-transparent rounded-lg hover:bg-emerald-700 transition-colors shadow-xs flex items-center gap-2">
                  <Printer className="w-4 h-4" /> Proceed to Print
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
