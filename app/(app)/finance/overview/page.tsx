'use client'

import { useFinance } from '../finance-context'
import { useMemo } from 'react'
import { formatDate, formatCurrency } from '@/lib/utils'
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Scale,
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Grid,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts'

export default function OverviewPage() {
  const { incomes, expenses, metrics, loading } = useFinance()

  const totalIncome = useMemo(() => incomes.reduce((sum, i) => sum + i.amount, 0), [incomes])
  const totalExpense = useMemo(() => expenses.reduce((sum, e) => sum + e.amount, 0), [expenses])
  const netProfit = totalIncome - totalExpense
  const profitMargin = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0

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

  const recentTransactions = useMemo(() => {
    const combined = [
      ...incomes.map((i) => ({ type: 'INCOME' as const, ...i })),
      ...expenses.map((e) => ({ type: 'EXPENSE' as const, ...e })),
    ]
    return combined.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5)
  }, [incomes, expenses])

  return (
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
        </div>
      </div>
    </div>
  )
}
