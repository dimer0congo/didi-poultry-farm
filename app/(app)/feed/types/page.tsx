'use client'

import { useEffect, useState } from 'react'
import { Plus, Sliders, Loader2, Search, RefreshCw, DollarSign, Package, Pencil, Tag } from 'lucide-react'
import { toast } from 'sonner'
import FeedTabs from '@/components/feed/FeedTabs'
import FeedTypeModal from '@/components/feed/FeedTypeModal'

export default function FeedTypesPage() {
  const [types, setTypes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)

  const fetchTypes = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/feed')
      const data = await res.json()
      if (res.ok) {
        setTypes(data.feedTypes)
      } else {
        toast.error('Failed to load feed types')
      }
    } catch {
      toast.error('Connection error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchTypes() }, [])

  const filtered = types.filter((t) =>
    t.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6 page-enter">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Feed Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Track consumption, inventory and feed efficiency</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchTypes} className="btn-secondary gap-1.5" disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button onClick={() => setShowModal(true)} className="btn-primary gap-1.5">
            <Plus className="w-4 h-4" />
            New Feed Type
          </button>
        </div>
      </div>

      <FeedTabs />

      {/* Toolbar */}
      <div className="section-card p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search feed types…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-9 py-2 text-sm w-64"
            />
          </div>
          <p className="text-xs text-gray-400 font-medium">{filtered.length} type{filtered.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-green-500" />
          <span className="text-sm font-medium">Loading feed types…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="section-card">
          <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
            <Sliders className="w-10 h-10 text-gray-200" />
            <div className="text-center">
              <p className="text-sm font-semibold text-gray-500">No feed types found</p>
              <p className="text-xs text-gray-400 mt-1">Create your first feed formula to get started</p>
            </div>
            <button onClick={() => setShowModal(true)} className="btn-primary gap-1.5 mt-2">
              <Plus className="w-4 h-4" />
              New Feed Type
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Table View */}
          <div className="section-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-100">
                    <th className="py-3.5 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider" scope="col">Feed Type</th>
                    <th className="py-3.5 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider" scope="col">Unit</th>
                    <th className="py-3.5 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider" scope="col">Cost / Unit</th>
                    <th className="py-3.5 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider" scope="col">Supplier</th>
                    <th className="py-3.5 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider" scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-sm">
                  {filtered.map((t, idx) => {
                    const colors = ['bg-blue-100 text-blue-700', 'bg-green-100 text-green-700', 'bg-purple-100 text-purple-700', 'bg-amber-100 text-amber-700']
                    const colorClass = colors[idx % colors.length]
                    return (
                      <tr key={t.id} className="hover:bg-gray-50/60 transition-colors group">
                        <td className="py-3.5 px-6">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${colorClass}`}>
                              {t.name.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-semibold text-gray-900">{t.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-6">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 text-xs font-semibold">
                            <Tag className="w-3 h-3" />
                            {t.unit}
                          </span>
                        </td>
                        <td className="py-3.5 px-6">
                          <span className="font-bold text-gray-900">${Number(t.costPerUnit).toFixed(2)}</span>
                          <span className="text-gray-400 text-xs ml-1">/{t.unit}</span>
                        </td>
                        <td className="py-3.5 px-6 text-gray-500 text-sm">
                          {t.supplier || <span className="italic text-gray-300">—</span>}
                        </td>
                        <td className="py-3.5 px-6">
                          <button
                            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors opacity-0 group-hover:opacity-100"
                            aria-label={`Edit ${t.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Card Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((t, idx) => {
              const gradients = [
                'from-blue-50 to-blue-50/10 border-blue-100',
                'from-green-50 to-green-50/10 border-green-100',
                'from-purple-50 to-purple-50/10 border-purple-100',
                'from-amber-50 to-amber-50/10 border-amber-100',
              ]
              const iconColors = ['text-blue-500 bg-blue-100', 'text-green-600 bg-green-100', 'text-purple-500 bg-purple-100', 'text-amber-500 bg-amber-100']
              const gc = gradients[idx % gradients.length]
              const ic = iconColors[idx % iconColors.length]

              return (
                <div
                  key={t.id}
                  className={`relative bg-gradient-to-br ${gc} rounded-2xl border p-5 hover:shadow-md transition-all hover:-translate-y-0.5 group`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${ic}`}>
                      {t.name.charAt(0).toUpperCase()}
                    </div>
                    <button className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-white/80 transition-colors opacity-0 group-hover:opacity-100">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <h3 className="font-bold text-gray-900 mb-0.5">{t.name}</h3>
                  {t.supplier && (
                    <p className="text-xs text-gray-400 mb-3">{t.supplier}</p>
                  )}

                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/60">
                    <div className="flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-gray-400" />
                      <span className="text-xs text-gray-500 font-medium">per <strong className="text-gray-700">{t.unit}</strong></span>
                    </div>
                    <div className="flex items-center gap-1 text-gray-900">
                      <DollarSign className="w-3.5 h-3.5 text-green-600" />
                      <span className="text-sm font-bold">{Number(t.costPerUnit).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              )
            })}

            {/* Add new card */}
            <button
              onClick={() => setShowModal(true)}
              className="rounded-2xl border-2 border-dashed border-gray-200 p-5 flex flex-col items-center justify-center gap-2 text-gray-400 hover:border-green-300 hover:text-green-600 hover:bg-green-50/30 transition-all min-h-[140px]"
            >
              <Plus className="w-6 h-6" />
              <span className="text-sm font-medium">Add Feed Type</span>
            </button>
          </div>
        </>
      )}

      <FeedTypeModal open={showModal} onClose={() => setShowModal(false)} onSuccess={fetchTypes} />
    </div>
  )
}
