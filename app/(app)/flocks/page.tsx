'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, LayoutGrid, List, Search, Bird, Loader2, Pencil, Trash2, DollarSign, CheckCircle2 } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import { formatDate } from '@/lib/utils'

interface Flock {
  id: string; name: string; breed: string; arrivalDate: string; quantity: number
  currentQuantity: number; status: string; notes: string | null; createdAt: string
  purchasePrice: number;
  ageAtArrivalDays: number;
  layingAgeRequirementDays: number;
  _count: { eggProductions: number; mortalityLogs: number }
}

type ViewMode = 'table' | 'kanban'
const statusColors: Record<string, string> = { GROWING: 'badge-blue', LAYING: 'badge-green', SOLD: 'badge-yellow', COMPLETED: 'badge-gray' }

export default function FlocksPage() {
  const [flocks, setFlocks] = useState<Flock[]>([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<ViewMode>('table')
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editFlock, setEditFlock] = useState<Flock | null>(null)
  const [formData, setFormData] = useState({ name: '', breed: '', arrivalDate: '', quantity: '', status: 'GROWING', notes: '', purchaseCost: '', ageAtArrivalDays: '0', layingAgeRequirementDays: '126' })
  const [saving, setSaving] = useState(false)

  const fetchFlocks = () => {
    fetch('/api/flocks').then(r => r.json()).then(d => { if (Array.isArray(d)) setFlocks(d) }).finally(() => setLoading(false))
  }
  useEffect(() => { fetchFlocks() }, [])

  const filtered = flocks.filter(f => f.name.toLowerCase().includes(search.toLowerCase()) || f.breed.toLowerCase().includes(search.toLowerCase()))

  const getFlockAge = (flock: Flock) => {
    const daysSince = Math.floor((new Date().getTime() - new Date(flock.arrivalDate).getTime()) / (1000 * 60 * 60 * 24))
    const ageDays = (flock.ageAtArrivalDays || 0) + daysSince
    const reqDays = flock.layingAgeRequirementDays || 126
    const isReady = ageDays >= reqDays || flock.status === 'LAYING'
    return { ageDays, ageWeeks: (ageDays / 7).toFixed(1), reqDays, isReady }
  }

  const openCreate = () => { setEditFlock(null); setFormData({ name: '', breed: '', arrivalDate: '', quantity: '', status: 'GROWING', notes: '', purchaseCost: '', ageAtArrivalDays: '0', layingAgeRequirementDays: '126' }); setShowModal(true) }
  const openEdit = (flock: Flock) => {
    setEditFlock(flock)
    setFormData({ name: flock.name, breed: flock.breed, arrivalDate: flock.arrivalDate.split('T')[0], quantity: String(flock.quantity), status: flock.status, notes: flock.notes || '', purchaseCost: String(flock.purchasePrice || ''), ageAtArrivalDays: String(flock.ageAtArrivalDays || 0), layingAgeRequirementDays: String(flock.layingAgeRequirementDays || 126) })
    setShowModal(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true)
    const url = editFlock ? `/api/flocks/${editFlock.id}` : '/api/flocks'
    const payload = {
      ...formData,
      purchasePrice: parseFloat(formData.purchaseCost || '0'),
    }
    const res = await fetch(url, { method: editFlock ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    if (res.ok) { toast.success(editFlock ? 'Flock updated' : 'Flock created'); setShowModal(false); fetchFlocks() } else toast.error('Failed to save')
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this flock?')) return
    const res = await fetch(`/api/flocks/${id}`, { method: 'DELETE' })
    if (res.ok) { toast.success('Flock deleted'); fetchFlocks() }
  }

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-green-500" /></div>

  return (
    <div className="space-y-4">
      <div className="page-header">
        <div><h2 className="page-title">Flock Management</h2><p className="text-sm text-gray-500">{flocks.length} flocks total</p></div>
        <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" /> New Flock</button>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search flocks..." value={search} onChange={e => setSearch(e.target.value)} className="input-field pl-9" />
        </div>
        <div className="flex border border-gray-200 rounded-lg overflow-hidden">
          <button onClick={() => setViewMode('table')} className={`p-2 ${viewMode === 'table' ? 'bg-green-50 text-green-600' : 'text-gray-400 hover:text-gray-600'}`}><List className="w-4 h-4" /></button>
          <button onClick={() => setViewMode('kanban')} className={`p-2 ${viewMode === 'kanban' ? 'bg-green-50 text-green-600' : 'text-gray-400 hover:text-gray-600'}`}><LayoutGrid className="w-4 h-4" /></button>
        </div>
      </div>

      {viewMode === 'table' && (
        <div className="section-card"><div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="border-b border-gray-100">
              <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-6 py-3">Name</th>
              <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-6 py-3">Breed</th>
              <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-6 py-3">Birds</th>
              <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-6 py-3">Purchase Price</th>
              <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-6 py-3">Arrival</th>
              <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-6 py-3">Age / Laying</th>
              <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-6 py-3">Status</th>
              <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wide px-6 py-3">Actions</th>
            </tr></thead>
            <tbody>{filtered.map(flock => {
              const age = getFlockAge(flock)
              return (
                <tr key={flock.id} className="border-b border-gray-50 table-row-hover">
                  <td className="px-6 py-4"><Link href={`/flocks/${flock.id}`} className="text-sm font-medium text-gray-900 hover:text-green-600">{flock.name}</Link></td>
                  <td className="px-6 py-4 text-sm text-gray-600">{flock.breed}</td>
                  <td className="px-6 py-4 text-sm text-gray-900 font-medium">{flock.currentQuantity} <span className="text-gray-400 font-normal">/ {flock.quantity}</span></td>
                  <td className="px-6 py-4 text-sm text-gray-900 font-medium">${flock.purchasePrice || 0}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{formatDate(flock.arrivalDate)}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm text-gray-700 font-medium">{age.ageWeeks}w</span>
                      {age.isReady ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                      ) : (
                        <span className="text-[10px] text-amber-600 font-semibold bg-amber-50 px-1.5 py-0.5 rounded-md">{age.reqDays - age.ageDays}d left</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4"><span className={`badge ${statusColors[flock.status]}`}>{flock.status}</span></td>
                  <td className="px-6 py-4 text-right"><div className="flex items-center justify-end gap-1">
                    <button onClick={() => openEdit(flock)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete(flock.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                  </div></td>
                </tr>
              )
            })}
              {filtered.length === 0 && <tr><td colSpan={8} className="px-6 py-12 text-center text-gray-400"><Bird className="w-10 h-10 mx-auto mb-2 text-gray-300" /><p>No flocks found</p></td></tr>}
            </tbody>
          </table>
        </div></div>
      )}

      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {['GROWING', 'LAYING', 'SOLD', 'COMPLETED'].map(status => (
            <div key={status} className="space-y-3">
              <div className="flex items-center gap-2 mb-2"><span className={`badge ${statusColors[status]}`}>{status}</span><span className="text-xs text-gray-400">{filtered.filter(f => f.status === status).length}</span></div>
              {filtered.filter(f => f.status === status).map(flock => {
                const age = getFlockAge(flock)
                return (
                  <motion.div key={flock.id} layout className="section-card p-4"><Link href={`/flocks/${flock.id}`} className="block">
                    <h4 className="font-medium text-gray-900 text-sm">{flock.name}</h4>
                    <p className="text-xs text-gray-500 mt-1">{flock.breed} · Price: ${flock.purchasePrice || 0}</p>
                    <div className="flex items-center justify-between mt-2 text-xs">
                      <span className="text-gray-500">{flock.currentQuantity} birds</span>
                      <span className="flex items-center gap-1">
                        <span className="text-gray-500">{age.ageWeeks}w</span>
                        {age.isReady ? <CheckCircle2 className="w-3 h-3 text-green-500" /> : <span className="text-amber-600 font-semibold">{age.reqDays - age.ageDays}d</span>}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-1 text-xs"><span className="text-gray-400">{formatDate(flock.arrivalDate)}</span></div>
                  </Link></motion.div>
                )
              })}
              {filtered.filter(f => f.status === status).length === 0 && <p className="text-center text-gray-400 text-sm py-4">No {status.toLowerCase()} flocks</p>}
            </div>
          ))}
        </div>
      )}

      <AnimatePresence>{showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-gray-100"><h3 className="text-lg font-semibold">{editFlock ? 'Edit Flock' : 'New Flock'}</h3></div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Name</label><input className="input-field" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required /></div>
                <div><label className="label">Breed</label><input className="input-field" value={formData.breed} onChange={e => setFormData({ ...formData, breed: e.target.value })} required /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Arrival Date</label><input type="date" className="input-field" value={formData.arrivalDate} onChange={e => setFormData({ ...formData, arrivalDate: e.target.value })} required /></div>
                <div><label className="label">Quantity</label><input type="number" className="input-field" value={formData.quantity} onChange={e => setFormData({ ...formData, quantity: e.target.value })} required min="1" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Age at Arrival (Days)</label><input type="number" className="input-field" value={formData.ageAtArrivalDays} onChange={e => setFormData({ ...formData, ageAtArrivalDays: e.target.value })} required min="0" /></div>
                <div><label className="label">Laying Age Req. (Days)</label><input type="number" className="input-field" value={formData.layingAgeRequirementDays} onChange={e => setFormData({ ...formData, layingAgeRequirementDays: e.target.value })} required min="0" /></div>
              </div>
              <div><label className="label">Status</label><select className="input-field" value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })}><option value="GROWING">Growing</option><option value="LAYING">Laying</option><option value="SOLD">Sold</option><option value="COMPLETED">Completed</option></select></div>
              <div><label className="label">Notes</label><textarea className="input-field" rows={3} value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} /></div>
              <div>
                <label className="label flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5 text-green-600" />Purchase Price (optional)</label>
                <input type="number" step="0.01" min="0" className="input-field" placeholder="e.g. 25000" value={formData.purchaseCost} onChange={e => setFormData({ ...formData, purchaseCost: e.target.value })} />
                {!editFlock && <p className="text-xs text-gray-400 mt-1">Auto-logged as a BIRDS expense in Finance</p>}
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : (editFlock ? 'Update' : 'Create')}</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}</AnimatePresence>
    </div>
  )
}
