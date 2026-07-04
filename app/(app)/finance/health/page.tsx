'use client'

import { useFinance } from '../finance-context'
import { useMemo, useState } from 'react'
import { formatDate, formatCurrency } from '@/lib/utils'
import { Search, Loader2 } from 'lucide-react'

export default function HealthExpensesPage() {
  const { expenses, loading } = useFinance()
  const healthExpenses = useMemo(() => expenses.filter(e => e.category === 'HEALTH'), [expenses])
  
  const [searchQuery, setSearchQuery] = useState('')

  const filteredHealth = useMemo(() => {
    return healthExpenses
      .filter((e) => e.description.toLowerCase().includes(searchQuery.toLowerCase()))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [healthExpenses, searchQuery])

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-xs">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search health expenses..."
            className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border-gray-200 rounded-xl focus:bg-white transition-all text-sm"
          />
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
                <th className="py-4 px-6">Description</th>
                <th className="py-4 px-6 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
              {filteredHealth.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50/30">
                  <td className="py-4 px-6">{formatDate(r.date)}</td>
                  <td className="py-4 px-6">{r.description}</td>
                  <td className="py-4 px-6 text-right font-bold text-red-600">{formatCurrency(r.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
