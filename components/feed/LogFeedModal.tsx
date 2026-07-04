'use client'

import { useEffect, useState } from 'react'
import { X, Loader2, Wheat, AlertCircle, Check, Users, ChevronDown, Bird } from 'lucide-react'
import { toast } from 'sonner'

interface Props {
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

export default function LogFeedModal({ open, onClose, onSuccess }: Props) {
  const [flocks, setFlocks] = useState<any[]>([])
  const [feedTypes, setFeedTypes] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [flockDropdownOpen, setFlockDropdownOpen] = useState(false)

  const [selectedFlockIds, setSelectedFlockIds] = useState<string[]>([])
  const [form, setForm] = useState({
    feedTypeId: '',
    date: new Date().toISOString().split('T')[0],
    quantity: '',
    totalCost: '',
  })

  useEffect(() => {
    if (!open) return
    const load = async () => {
      setFetching(true)
      try {
        const [flocksRes, feedRes] = await Promise.all([
          fetch('/api/flocks'),
          fetch('/api/feed'),
        ])
        const flocksData = await flocksRes.json()
        const feedData = await feedRes.json()
        setFlocks(
          Array.isArray(flocksData)
            ? flocksData.filter((f: any) => f.status !== 'SOLD' && f.status !== 'COMPLETED')
            : []
        )
        setFeedTypes(feedData.feedTypes || [])
      } catch {
        toast.error('Failed to load data')
      } finally {
        setFetching(false)
      }
    }
    load()
  }, [open])

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!flockDropdownOpen) return
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (!target.closest('#flock-dropdown-wrapper')) {
        setFlockDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [flockDropdownOpen])

  const allSelected = flocks.length > 0 && selectedFlockIds.length === flocks.length
  const totalBirds = flocks
    .filter((f) => selectedFlockIds.includes(f.id))
    .reduce((s, f) => s + (f.currentQuantity || 0), 0)

  const toggleAll = () => {
    if (allSelected) {
      setSelectedFlockIds([])
    } else {
      setSelectedFlockIds(flocks.map((f) => f.id))
    }
  }

  const selectAll = () => {
    setSelectedFlockIds(flocks.map((f) => f.id))
  }

  const toggleFlock = (id: string) => {
    setSelectedFlockIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const selectedFeedType = feedTypes.find((f) => f.id === form.feedTypeId)

  // Auto-calc cost
  useEffect(() => {
    if (selectedFeedType && form.quantity) {
      const auto = (parseFloat(form.quantity) * selectedFeedType.costPerUnit).toFixed(2)
      setForm((p) => ({ ...p, totalCost: auto }))
    }
  }, [form.quantity, form.feedTypeId])

  const flockLabel = () => {
    if (selectedFlockIds.length === 0) return 'Select flock(s)…'
    if (allSelected) return `All flocks (${flocks.length})`
    if (selectedFlockIds.length === 1) {
      const f = flocks.find((x) => x.id === selectedFlockIds[0])
      return f ? `${f.name} (${f.currentQuantity?.toLocaleString()} birds)` : '1 flock selected'
    }
    return `${selectedFlockIds.length} flocks selected`
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedFlockIds.length === 0 || !form.feedTypeId || !form.date || !form.quantity) {
      toast.error('Please fill all required fields and select at least one flock')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flockIds: selectedFlockIds,
          feedTypeId: form.feedTypeId,
          date: form.date,
          quantity: parseFloat(form.quantity),
          totalCost: parseFloat(form.totalCost || '0'),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      const flockCount = selectedFlockIds.length
      toast.success(
        flockCount > 1
          ? `Feed logged across ${flockCount} flocks (auto-split by bird count)`
          : 'Feed log recorded successfully'
      )
      setSelectedFlockIds([])
      setForm({ feedTypeId: '', date: new Date().toISOString().split('T')[0], quantity: '', totalCost: '' })
      onSuccess()
      onClose()
    } catch (err: any) {
      toast.error(err.message || 'Failed to log feed')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    setFlockDropdownOpen(false)
    onClose()
  }

  if (!open) return null

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-green-100 flex items-center justify-center">
              <Wheat className="w-5 h-5 text-green-700" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Log Feed Consumption</h2>
              <p className="text-xs text-gray-400 mt-0.5">Record feed given to one or more flocks</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {fetching ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-green-500" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">

            {/* Flock multi-select */}
            <div>
              <label className="label">
                Flock(s) <span className="text-red-500">*</span>
              </label>

              {flocks.length === 0 ? (
                <p className="text-xs text-amber-600 flex items-center gap-1.5 py-2">
                  <AlertCircle className="w-3.5 h-3.5" /> No active flocks found
                </p>
              ) : (
                <div id="flock-dropdown-wrapper" className="relative">
                  {/* Trigger */}
                  <button
                    type="button"
                    onClick={() => setFlockDropdownOpen((v) => !v)}
                    className={`input-field flex items-center justify-between gap-2 text-left cursor-pointer ${
                      selectedFlockIds.length > 0 ? 'text-gray-900' : 'text-gray-400'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {selectedFlockIds.length > 0 && (
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-green-100 text-green-700 text-[10px] font-bold shrink-0">
                          {selectedFlockIds.length}
                        </span>
                      )}
                      <span className="truncate text-sm">{flockLabel()}</span>
                    </span>
                    <ChevronDown className={`w-4 h-4 shrink-0 text-gray-400 transition-transform ${flockDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown */}
                  {flockDropdownOpen && (
                    <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
                      {/* Select All */}
                      <button
                        type="button"
                        onClick={toggleAll}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors border-b border-gray-100 text-sm font-semibold text-gray-700"
                      >
                        <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors shrink-0 ${
                          allSelected ? 'bg-green-600 border-green-600' : 'border-gray-300'
                        }`}>
                          {allSelected && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <Users className="w-4 h-4 text-gray-400" />
                        <span>All Flocks</span>
                        <span className="ml-auto text-xs text-gray-400 font-normal">
                          {flocks.reduce((s, f) => s + (f.currentQuantity || 0), 0).toLocaleString()} total birds
                        </span>
                      </button>

                      {/* Individual flocks */}
                      <div className="max-h-52 overflow-y-auto">
                        {flocks.map((f) => {
                          const checked = selectedFlockIds.includes(f.id)
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => toggleFlock(f.id)}
                              className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors text-sm text-gray-700"
                            >
                              <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors shrink-0 ${
                                checked ? 'bg-green-600 border-green-600' : 'border-gray-300'
                              }`}>
                                {checked && <Check className="w-3 h-3 text-white" />}
                              </div>
                              <Bird className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                              <span className="flex-1 text-left font-medium">{f.name}</span>
                              <span className="text-xs text-gray-400 shrink-0">
                                {f.currentQuantity?.toLocaleString()} birds
                              </span>
                            </button>
                          )
                        })}
                      </div>

                      {/* Footer */}
                      <div className="px-4 py-2.5 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                        <span className="text-xs text-gray-500">
                          {selectedFlockIds.length} of {flocks.length} selected
                        </span>
                        <button
                          type="button"
                          onClick={() => setFlockDropdownOpen(false)}
                          className="text-xs text-green-700 font-semibold hover:underline"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Selection summary */}
              {selectedFlockIds.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedFlockIds.length === flocks.length ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-green-100 text-green-800 text-xs font-semibold">
                      <Users className="w-3 h-3" />
                      All {flocks.length} flocks · {totalBirds.toLocaleString()} birds
                    </span>
                  ) : (
                    flocks
                      .filter((f) => selectedFlockIds.includes(f.id))
                      .map((f) => (
                        <span
                          key={f.id}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold"
                        >
                          {f.name}
                          <button
                            type="button"
                            onClick={() => toggleFlock(f.id)}
                            className="ml-0.5 hover:text-blue-900"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))
                  )}
                </div>
              )}

              {selectedFlockIds.length > 1 && (
                <p className="text-xs text-gray-400 mt-1.5 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 text-amber-500" />
                  Feed quantity will be auto-split proportionally by bird count across {selectedFlockIds.length} flocks
                </p>
              )}
            </div>

            {/* Feed Type */}
            <div>
              <label className="label" htmlFor="lf-type">Feed Type <span className="text-red-500">*</span></label>
              <select
                id="lf-type"
                className="input-field"
                value={form.feedTypeId}
                onChange={(e) => setForm((p) => ({ ...p, feedTypeId: e.target.value, totalCost: '' }))}
                required
              >
                <option value="">Select feed type…</option>
                {feedTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} — {t.unit} @ ${t.costPerUnit}
                  </option>
                ))}
              </select>
            </div>

            {/* Date + Quantity */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="lf-date">Date <span className="text-red-500">*</span></label>
                <input
                  id="lf-date"
                  type="date"
                  className="input-field"
                  value={form.date}
                  max={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="lf-qty">
                  Quantity {selectedFeedType ? `(${selectedFeedType.unit})` : ''} <span className="text-red-500">*</span>
                </label>
                <input
                  id="lf-qty"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="e.g. 50"
                  className="input-field"
                  value={form.quantity}
                  onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
                  required
                />
              </div>
            </div>

            {/* Total Cost */}
            <div>
              <label className="label" htmlFor="lf-cost">Total Cost ($)</label>
              <input
                id="lf-cost"
                type="number"
                min="0"
                step="0.01"
                placeholder={
                  selectedFeedType && form.quantity
                    ? `Auto: $${(parseFloat(form.quantity || '0') * selectedFeedType.costPerUnit).toFixed(2)}`
                    : 'Auto-calculated'
                }
                className="input-field"
                value={form.totalCost}
                onChange={(e) => setForm((p) => ({ ...p, totalCost: e.target.value }))}
              />
              <p className="text-xs text-gray-400 mt-1">Leave blank to auto-calculate from feed type cost</p>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={handleClose} className="btn-secondary flex-1 justify-center">
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || selectedFlockIds.length === 0}
                className="btn-primary flex-1 justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {loading
                  ? 'Saving…'
                  : selectedFlockIds.length > 1
                    ? `Log Feed for ${selectedFlockIds.length} Flocks`
                    : 'Log Feed'
                }
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
