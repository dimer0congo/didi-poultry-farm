'use client'

import { useEffect, useState } from 'react'
import { X, Loader2, Package, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'

interface Props {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  /** Pre-select a specific inventory item (e.g. from card click) */
  preselectedItemId?: string
}

export default function RestockModal({ open, onClose, onSuccess, preselectedItemId }: Props) {
  const [items, setItems] = useState<any[]>([])
  const [feedTypes, setFeedTypes] = useState<any[]>([])
  const [fetching, setFetching] = useState(true)
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState<'restock' | 'adjust'>('restock')

  const [form, setForm] = useState({
    // restock mode
    feedTypeId: '',
    restockQty: '',
    restockCost: '',
    restockDate: new Date().toISOString().split('T')[0],
    restockNote: '',
    // adjust mode
    itemId: preselectedItemId || '',
    adjType: 'IN' as 'IN' | 'OUT',
    adjQty: '',
    adjNote: '',
    adjDate: new Date().toISOString().split('T')[0],
  })

  const selectAll = () => {
    setForm(p => ({ ...p, itemId: '' }))
  }

  const selectAllItem = () => {
    setForm(p => ({ ...p, itemId: '' }))
  }

  useEffect(() => {
    if (!open) return
    const load = async () => {
      setFetching(true)
      try {
        const [invRes, feedRes] = await Promise.all([
          fetch('/api/inventory?category=FEED'),
          fetch('/api/feed'),
        ])
        const invData = await invRes.json()
        const feedData = await feedRes.json()
        setItems(Array.isArray(invData) ? invData : [])
        setFeedTypes(feedData.feedTypes || [])
        if (preselectedItemId) {
          setForm((p) => ({ ...p, itemId: preselectedItemId }))
          setMode('adjust')
        }
      } catch {
        toast.error('Failed to load data')
      } finally {
        setFetching(false)
      }
    }
    load()
  }, [open])

  const selectedFeedType = feedTypes.find((f) => f.id === form.feedTypeId)

  // Auto calc restock cost
  useEffect(() => {
    if (selectedFeedType && form.restockQty && !form.restockCost) {
      setForm((p) => ({
        ...p,
        restockCost: (parseFloat(form.restockQty) * selectedFeedType.costPerUnit).toFixed(2),
      }))
    }
  }, [form.restockQty, form.feedTypeId])

  const handleRestock = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.feedTypeId || !form.restockQty) {
      toast.error('Select feed type and enter quantity')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'restock_feed',
          feedTypeId: form.feedTypeId,
          quantity: parseFloat(form.restockQty),
          totalCost: parseFloat(form.restockCost || '0'),
          date: form.restockDate,
          note: form.restockNote || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      toast.success(`Restocked ${form.restockQty} ${selectedFeedType?.unit || 'kg'} successfully`)
      setForm((p) => ({ ...p, feedTypeId: '', restockQty: '', restockCost: '', restockNote: '' }))
      onSuccess()
      onClose()
    } catch (err: any) {
      toast.error(err.message || 'Failed to restock')
    } finally {
      setLoading(false)
    }
  }

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.itemId || !form.adjQty) {
      toast.error('Select item and enter quantity')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: form.itemId,
          type: form.adjType,
          quantity: parseFloat(form.adjQty),
          date: form.adjDate,
          note: form.adjNote || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      toast.success(`Stock ${form.adjType === 'IN' ? 'added' : 'deducted'} successfully`)
      setForm((p) => ({ ...p, itemId: '', adjQty: '', adjNote: '' }))
      onSuccess()
      onClose()
    } catch (err: any) {
      toast.error(err.message || 'Failed to adjust stock')
    } finally {
      setLoading(false)
    }
  }

  if (!open) return null

    const selectedItem = items.find((i) => i.id === form.itemId)
    const allSelected = items.length > 0 && form.itemId === ''

    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-box" onClick={(e) => e.stopPropagation()}>
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center">
                <Package className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900">Feed Stock Manager</h2>
                <p className="text-xs text-gray-400 mt-0.5">Restock feed or adjust inventory levels</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="flex gap-0 border-b border-gray-100">
            <button
              type="button"
              onClick={() => setMode('restock')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors border-b-2 ${mode === 'restock' ? 'border-green-500 text-green-700 bg-green-50/50' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              <TrendingUp className="w-4 h-4" />
              Restock Feed
            </button>
            <button
              type="button"
              onClick={() => setMode('adjust')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors border-b-2 ${mode === 'adjust' ? 'border-blue-500 text-blue-700 bg-blue-50/50' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              <TrendingDown className="w-4 h-4" />
              Stock Adjustment
            </button>
          </div>

        {fetching ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-green-500" />
          </div>
        ) : mode === 'restock' ? (
          <form onSubmit={handleRestock} className="p-6 space-y-4">
            {/* Feed Type */}
            <div>
              <label className="label" htmlFor="rs-type">Feed Type <span className="text-red-500">*</span></label>
              <select
                id="rs-type"
                className="input-field"
                value={form.feedTypeId}
                onChange={(e) => setForm((p) => ({ ...p, feedTypeId: e.target.value, restockCost: '' }))}
                required
              >
                <option value="">Select feed type to restock…</option>
                {feedTypes.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} — {t.unit} @ ${t.costPerUnit}</option>
                ))}
              </select>
              {feedTypes.length === 0 && (
                <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> No feed types found. Create one first.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="rs-qty">
                  Quantity {selectedFeedType ? `(${selectedFeedType.unit})` : ''} <span className="text-red-500">*</span>
                </label>
                <input
                  id="rs-qty"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="e.g. 200"
                  className="input-field"
                  value={form.restockQty}
                  onChange={(e) => setForm((p) => ({ ...p, restockQty: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="rs-date">Date <span className="text-red-500">*</span></label>
                <input
                  id="rs-date"
                  type="date"
                  className="input-field"
                  value={form.restockDate}
                  max={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setForm((p) => ({ ...p, restockDate: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="rs-cost">Total Cost ($)</label>
              <input
                id="rs-cost"
                type="number"
                min="0"
                step="0.01"
                placeholder={selectedFeedType && form.restockQty ? `Auto: $${(parseFloat(form.restockQty || '0') * selectedFeedType.costPerUnit).toFixed(2)}` : 'Auto-calculated'}
                className="input-field"
                value={form.restockCost}
                onChange={(e) => setForm((p) => ({ ...p, restockCost: e.target.value }))}
              />
              <p className="text-xs text-gray-400 mt-1">Leave blank to auto-calculate. This logs a FEED expense.</p>
            </div>

            <div>
              <label className="label" htmlFor="rs-note">Note (optional)</label>
              <input
                id="rs-note"
                type="text"
                placeholder="e.g. Purchase from supplier X"
                className="input-field"
                value={form.restockNote}
                onChange={(e) => setForm((p) => ({ ...p, restockNote: e.target.value }))}
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
              <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center gap-2 bg-green-700">
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {loading ? 'Restocking…' : '+ Add to Stock'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleAdjust} className="p-6 space-y-4">
            {/* Item */}
            <div>
              <label className="label" htmlFor="adj-item">Inventory Item <span className="text-red-500">*</span></label>
              <select
                id="adj-item"
                className="input-field"
                value={form.itemId}
                onChange={(e) => setForm((p) => ({ ...p, itemId: e.target.value }))}
                required
              >
                <option value="">Select item…</option>
                {items.map((i) => (
                  <option key={i.id} value={i.id}>{i.name} — Current: {i.quantity} {i.unit}</option>
                ))}
              </select>
            </div>

            {selectedItem && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-50 border border-gray-100">
                <Package className="w-4 h-4 text-gray-400" />
                <div>
                  <p className="text-xs font-semibold text-gray-700">{selectedItem.name}</p>
                  <p className="text-xs text-gray-400">Current stock: <strong className="text-gray-700">{selectedItem.quantity} {selectedItem.unit}</strong></p>
                </div>
              </div>
            )}

            {/* Stock In / Out toggle */}
            <div>
              <label className="label">Adjustment Type <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, adjType: 'IN' }))}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-lg border text-sm font-semibold transition-all ${
                    form.adjType === 'IN'
                      ? 'bg-green-600 text-white border-green-600 shadow-sm'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-green-300 hover:text-green-700'
                  }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  Stock IN
                </button>
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, adjType: 'OUT' }))}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-lg border text-sm font-semibold transition-all ${
                    form.adjType === 'OUT'
                      ? 'bg-red-500 text-white border-red-500 shadow-sm'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-red-300 hover:text-red-600'
                  }`}
                >
                  <TrendingDown className="w-4 h-4" />
                  Stock OUT
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="adj-qty">
                  Quantity {selectedItem ? `(${selectedItem.unit})` : ''} <span className="text-red-500">*</span>
                </label>
                <input
                  id="adj-qty"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="e.g. 50"
                  className="input-field"
                  value={form.adjQty}
                  onChange={(e) => setForm((p) => ({ ...p, adjQty: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="adj-date">Date</label>
                <input
                  id="adj-date"
                  type="date"
                  className="input-field"
                  value={form.adjDate}
                  max={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setForm((p) => ({ ...p, adjDate: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="adj-note">Reason / Note</label>
              <input
                id="adj-note"
                type="text"
                placeholder="e.g. Manual correction, damaged stock…"
                className="input-field"
                value={form.adjNote}
                onChange={(e) => setForm((p) => ({ ...p, adjNote: e.target.value }))}
              />
            </div>

            {form.adjType === 'OUT' && selectedItem && form.adjQty && parseFloat(form.adjQty) > selectedItem.quantity && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-100">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <p className="text-xs text-red-700 font-medium">
                  Warning: Removing more than current stock ({selectedItem.quantity} {selectedItem.unit}). This will result in negative stock.
                </p>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
              <button
                type="submit"
                disabled={loading}
                className={`flex-1 justify-center gap-2 btn-primary ${form.adjType === 'OUT' ? 'bg-red-500 hover:bg-red-600' : 'bg-green-700'}`}
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {loading ? 'Saving…' : form.adjType === 'IN' ? '+ Add Stock' : '− Remove Stock'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
