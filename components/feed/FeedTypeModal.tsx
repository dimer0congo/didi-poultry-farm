'use client'

import { useState } from 'react'
import { X, Loader2, Sliders } from 'lucide-react'
import { toast } from 'sonner'

interface Props {
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

const UNITS = ['kg', 'g', 'bag', 'ton', 'liter', 'lb']

export default function FeedTypeModal({ open, onClose, onSuccess }: Props) {
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: '',
    unit: 'kg',
    costPerUnit: '',
    supplier: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.costPerUnit) {
      toast.error('Name and cost per unit are required')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_feed_type',
          name: form.name.trim(),
          unit: form.unit,
          costPerUnit: parseFloat(form.costPerUnit),
          supplier: form.supplier.trim() || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      toast.success(`Feed type "${form.name}" created successfully`)
      setForm({ name: '', unit: 'kg', costPerUnit: '', supplier: '' })
      onSuccess()
      onClose()
    } catch (err: any) {
      toast.error(err.message || 'Failed to create feed type')
    } finally {
      setLoading(false)
    }
  }

  if (!open) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-100 flex items-center justify-center">
              <Sliders className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">New Feed Type</h2>
              <p className="text-xs text-gray-400 mt-0.5">Add a feed formula to your farm</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Name */}
          <div>
            <label className="label" htmlFor="ft-name">Feed Name <span className="text-red-500">*</span></label>
            <input
              id="ft-name"
              type="text"
              placeholder="e.g. Layer Mash, Starter Crumble…"
              className="input-field"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
              autoFocus
            />
          </div>

          {/* Unit + Cost row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="ft-unit">Unit <span className="text-red-500">*</span></label>
              <select
                id="ft-unit"
                className="input-field"
                value={form.unit}
                onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="ft-cost">Cost per {form.unit} ($) <span className="text-red-500">*</span></label>
              <input
                id="ft-cost"
                type="number"
                min="0"
                step="0.01"
                placeholder="e.g. 0.45"
                className="input-field"
                value={form.costPerUnit}
                onChange={(e) => setForm((p) => ({ ...p, costPerUnit: e.target.value }))}
                required
              />
            </div>
          </div>

          {/* Supplier */}
          <div>
            <label className="label" htmlFor="ft-supplier">Supplier (optional)</label>
            <input
              id="ft-supplier"
              type="text"
              placeholder="e.g. AgroSupply Ltd"
              className="input-field"
              value={form.supplier}
              onChange={(e) => setForm((p) => ({ ...p, supplier: e.target.value }))}
            />
          </div>

          {/* Cost preview */}
          {form.costPerUnit && (
            <div className="p-3 rounded-lg bg-purple-50 border border-purple-100">
              <p className="text-xs text-purple-700 font-medium">
                💡 Consuming <strong>100 {form.unit}</strong> of this feed will cost <strong>${(100 * parseFloat(form.costPerUnit || '0')).toFixed(2)}</strong>
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Creating…' : 'Create Feed Type'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
