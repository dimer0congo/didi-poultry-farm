'use client'

import { useFinance } from '../finance-context'
import { useMemo, useState } from 'react'
import { formatDate, formatCurrency } from '@/lib/utils'
import { Search, Filter, X, Loader2, ArrowDownLeft } from 'lucide-react'

export default function IncomePage() {
  const { incomes, loading } = useFinance()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL')

  const filteredIncomes = useMemo(() => {
    return incomes
      .filter((i) => {
        const matchSearch = i.description.toLowerCase().includes(searchQuery.toLowerCase()) || i.category.toLowerCase().includes(searchQuery.toLowerCase())
        const matchCategory = selectedCategory === 'ALL' || i.category === selectedCategory
        return matchSearch && matchCategory
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [incomes, searchQuery, selectedCategory])

  const allCategories = useMemo(() => Array.from(new Set(incomes.map(i => i.category))), [incomes])

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs space-y-4">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search income by description or category..."
              className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border-gray-200 rounded-xl focus:bg-white transition-all text-sm"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="input-field py-2.5 bg-gray-50 border-gray-200 rounded-xl text-sm"
          >
            <option value="ALL">All Categories</option>
            {allCategories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-xs overflow-hidden">
        {loading ? (
          <div className="text-center py-20 text-gray-500">Loading...</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                <th className="py-4 px-6">Date</th>
                <th className="py-4 px-6">Category</th>
                <th className="py-4 px-6">Description</th>
                <th className="py-4 px-6 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
              {filteredIncomes.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50/30">
                  <td className="py-4 px-6">{formatDate(r.date)}</td>
                  <td className="py-4 px-6">{r.category}</td>
                  <td className="py-4 px-6">{r.description}</td>
                  <td className="py-4 px-6 text-right font-bold text-emerald-700">+{formatCurrency(r.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
