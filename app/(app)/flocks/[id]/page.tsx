'use client'

import { useEffect, useState, use } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Bird, Egg, Skull, Wheat, Loader2, DollarSign, Plus, AlertOctagon, AlertTriangle, Trash2, Clock, CheckCircle2 } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import { formatDate } from '@/lib/utils'

interface FlockDetail {
  id: string; name: string; breed: string; arrivalDate: string; quantity: number
  currentQuantity: number; status: string; notes: string | null; purchasePrice: number
  ageAtArrivalDays: number; layingAgeRequirementDays: number
  mortalityLogs: Array<{ id: string; date: string; count: number; reason: string | null }>
  eggProductions: Array<{ id: string; date: string; totalEggs: number; damagedEggs: number }>
  feedLogs: Array<{ id: string; date: string; quantity: number; totalCost: number; feedType: { name: string } }>
  vaccinations: Array<{ id: string; date: string; vaccineName: string; dose: string | null }>
}

const statusColors: Record<string, string> = { GROWING: 'badge-blue', LAYING: 'badge-green', SOLD: 'badge-yellow', COMPLETED: 'badge-gray' }

export default function FlockDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [flock, setFlock] = useState<FlockDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [showMortalityModal, setShowMortalityModal] = useState(false)
  const [savingMortality, setSavingMortality] = useState(false)
  const [mortalityForm, setMortalityForm] = useState({
    date: new Date().toISOString().split('T')[0],
    count: '',
    reason: ''
  })

  const fetchFlock = () => {
    setLoading(true)
    fetch(`/api/flocks/${id}`)
      .then(r => r.json())
      .then(d => { setFlock(d); setLoading(false) })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    fetchFlock()
  }, [id])

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-green-500" /></div>
  if (!flock) return <div className="text-center py-12 text-gray-500">Flock not found</div>

  const totalEggs = flock.eggProductions.reduce((s, e) => s + e.totalEggs, 0)
  const totalMortality = flock.mortalityLogs.reduce((s, m) => s + m.count, 0)
  const totalFeed = flock.feedLogs.reduce((s, f) => s + f.quantity, 0)

  // Age calculations
  const daysSinceArrival = Math.floor((new Date().getTime() - new Date(flock.arrivalDate).getTime()) / (1000 * 60 * 60 * 24))
  const currentAgeDays = (flock.ageAtArrivalDays || 0) + daysSinceArrival
  const currentAgeWeeks = (currentAgeDays / 7).toFixed(1)
  const layingReq = flock.layingAgeRequirementDays || 126
  const layingReqWeeks = (layingReq / 7).toFixed(1)
  const ageProgress = Math.min((currentAgeDays / layingReq) * 100, 100)
  const isLayingReady = currentAgeDays >= layingReq || flock.status === 'LAYING'

  // Calculations for Advanced ERP metrics
  const mortalityRatePercent = flock.quantity > 0 ? (totalMortality / flock.quantity) * 100 : 0
  
  // Lay Rate = total eggs produced / (current quantity * laying days)
  // Simplified Lay Rate estimation: percentage of birds laying eggs based on recent productions
  const recentProduction = flock.eggProductions[0]?.totalEggs || 0
  const layRate = flock.currentQuantity > 0 ? ((recentProduction / flock.currentQuantity) * 100).toFixed(1) : '0'

  // Feed Conversion Ratio (FCR) = Feed Consumed (kg) / Egg Trays produced (1 tray = 30 eggs)
  const eggTrays = totalEggs / 30
  const fcr = eggTrays > 0 ? (totalFeed / eggTrays).toFixed(2) : '—'

  const handleLogMortality = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!mortalityForm.count || !mortalityForm.date) {
      toast.error('Please fill in all required fields')
      return
    }

    setSavingMortality(true)
    try {
      const res = await fetch('/api/flocks/mortality', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flockId: flock.id,
          ...mortalityForm
        })
      })
      const data = await res.json()
      if (res.ok) {
        toast.success('Mortality registered successfully')
        setShowMortalityModal(false)
        setMortalityForm({ date: new Date().toISOString().split('T')[0], count: '', reason: '' })
        fetchFlock()
      } else {
        toast.error(data.error || 'Failed to log mortality')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSavingMortality(false)
    }
  }

  const handleDeleteMortality = async (logId: string) => {
    if (!confirm('Are you sure you want to delete this log? This will add the birds back to the flock quantity.')) return
    try {
      const res = await fetch(`/api/flocks/mortality?id=${logId}`, { method: 'DELETE' })
      if (res.ok) {
        toast.success('Mortality log deleted and flock size restored')
        fetchFlock()
      } else {
        const d = await res.json()
        toast.error(d.error || 'Failed to delete log')
      }
    } catch {
      toast.error('Network error')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/flocks" className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600"><ArrowLeft className="w-5 h-5" /></Link>
          <div>
            <h2 className="page-title">{flock.name}</h2>
            <p className="text-sm text-gray-500">{flock.breed} · <span className={`badge ${statusColors[flock.status]}`}>{flock.status}</span></p>
          </div>
        </div>
        <div>
          <button 
            onClick={() => setShowMortalityModal(true)}
            className="btn-primary bg-red-600 hover:bg-red-700 text-white flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Register Mortality
          </button>
        </div>
      </div>

      {/* Anomaly Alerts (Mortality Rate check) */}
      {mortalityRatePercent >= 5 && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-red-50 border border-red-200 text-red-800 rounded-2xl p-4 flex gap-3">
          <AlertOctagon className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-sm">Critical Warning: High Flock Mortality!</h4>
            <p className="text-xs mt-1">Mortality rate is at <strong>{mortalityRatePercent.toFixed(1)}%</strong>. Immediate veterinary attention and environmental checks are highly recommended.</p>
          </div>
        </motion.div>
      )}
      {mortalityRatePercent >= 2 && mortalityRatePercent < 5 && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-4 flex gap-3">
          <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-sm">Warning: Elevated Mortality Rate</h4>
            <p className="text-xs mt-1">Mortality rate is at <strong>{mortalityRatePercent.toFixed(1)}%</strong>. Keep a close watch on feed and water consumption trends.</p>
          </div>
        </motion.div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Bird, label: 'Current Birds', value: flock.currentQuantity, sub: `/ ${flock.quantity} original`, color: 'text-green-600', bg: 'bg-green-50' },
          { icon: Egg, label: 'Laying Rate (Recent)', value: `${layRate}%`, sub: `${recentProduction} eggs today`, color: 'text-amber-600', bg: 'bg-amber-50' },
          { icon: Wheat, label: 'Feed Per Tray (FCR)', value: fcr === '—' ? '—' : `${fcr} kg`, sub: `Tray FCR ratio`, color: 'text-blue-600', bg: 'bg-blue-50' },
          { icon: Skull, label: 'Mortality Rate', value: `${mortalityRatePercent.toFixed(1)}%`, sub: `${totalMortality} total deaths`, color: 'text-red-500', bg: 'bg-red-50' },
        ].map((stat, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="kpi-card">
            <div className={`w-8 h-8 rounded-lg ${stat.bg} flex items-center justify-center mb-2`}><stat.icon className={`w-4 h-4 ${stat.color}`} /></div>
            <p className="text-xl font-bold text-gray-900">{stat.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
            <p className="text-[10px] text-gray-400 font-medium mt-1">{stat.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Details Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="section-card p-6 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <h3 className="text-base font-semibold text-gray-900">Flock Profile</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 text-sm">
            <div><p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Arrival Date</p><p className="font-semibold text-gray-800 mt-1">{formatDate(flock.arrivalDate)}</p></div>
            <div><p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Purchase Price</p><p className="font-semibold text-gray-800 mt-1">${flock.purchasePrice || 0}</p></div>
            <div><p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Breed Type</p><p className="font-semibold text-gray-800 mt-1">{flock.breed}</p></div>
            <div><p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Original Size</p><p className="font-semibold text-gray-800 mt-1">{flock.quantity} birds</p></div>
            <div><p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Current Size</p><p className="font-semibold text-gray-800 mt-1">{flock.currentQuantity} birds</p></div>
            <div><p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Status</p><p className="mt-1"><span className={`badge ${statusColors[flock.status]}`}>{flock.status}</span></p></div>
          </div>

          {/* Age & Laying Readiness */}
          <div className="pt-3 mt-1 border-t border-gray-100">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-gray-400" />
              <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Age & Laying Readiness</h4>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm mb-3">
              <div><p className="text-gray-400 text-[10px] font-semibold uppercase">Current Age</p><p className="font-bold text-gray-800 mt-0.5">{currentAgeDays} days <span className="text-gray-400 font-normal">({currentAgeWeeks} wks)</span></p></div>
              <div><p className="text-gray-400 text-[10px] font-semibold uppercase">Age at Arrival</p><p className="font-bold text-gray-800 mt-0.5">{flock.ageAtArrivalDays || 0} days</p></div>
              <div><p className="text-gray-400 text-[10px] font-semibold uppercase">Laying Req.</p><p className="font-bold text-gray-800 mt-0.5">{layingReq} days <span className="text-gray-400 font-normal">({layingReqWeeks} wks)</span></p></div>
              <div><p className="text-gray-400 text-[10px] font-semibold uppercase">Laying Ready</p>
                {isLayingReady ? (
                  <p className="font-bold text-green-600 mt-0.5 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Yes</p>
                ) : (
                  <p className="font-bold text-amber-600 mt-0.5">{layingReq - currentAgeDays} days left</p>
                )}
              </div>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-500 ${isLayingReady ? 'bg-green-500' : 'bg-amber-400'}`} style={{ width: `${ageProgress}%` }} />
            </div>
            <p className="text-[10px] text-gray-400 mt-1.5">{isLayingReady ? 'This flock has reached laying age and is eligible for egg production logging.' : `This flock needs ${layingReq - currentAgeDays} more days to reach laying age. You can manually set the status to LAYING to override.`}</p>
          </div>

          <div className="pt-2">
            <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Notes</p>
            <p className="text-gray-600 mt-1 bg-stone-50 p-3 rounded-xl border border-stone-100 min-h-[50px]">{flock.notes || 'No profile notes recorded'}</p>
          </div>
        </div>

        {/* Diagnostic/Treatment Summary Card */}
        <div className="section-card p-6 space-y-4">
          <h3 className="text-base font-semibold text-gray-900">Vaccinations Administered</h3>
          <div className="space-y-3">
            {flock.vaccinations.slice(0, 4).map((v) => (
              <div key={v.id} className="flex justify-between items-start text-xs border-b border-gray-50 pb-2">
                <div>
                  <p className="font-bold text-gray-800">{v.vaccineName}</p>
                  <p className="text-gray-400">{formatDate(v.date)}</p>
                </div>
                {v.dose && <span className="bg-green-50 text-green-700 px-2 py-0.5 rounded-md font-semibold">{v.dose}</span>}
              </div>
            ))}
            {flock.vaccinations.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-6">No vaccines logged</p>
            )}
          </div>
        </div>
      </div>

      {/* Logs Grid (Production & Mortality) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Egg Production Log */}
        <div className="section-card">
          <div className="px-6 py-4 border-b border-gray-100"><h3 className="text-base font-semibold text-gray-900">Recent Egg Production</h3></div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead><tr className="border-b border-gray-100 bg-gray-50/50 text-[10px] uppercase font-bold text-gray-400">
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Eggs</th>
                <th className="px-6 py-3">Damaged</th>
              </tr></thead>
              <tbody>
                {flock.eggProductions.slice(0, 8).map(e => (
                  <tr key={e.id} className="border-b border-gray-50 table-row-hover text-sm">
                    <td className="px-6 py-3.5 text-gray-600">{formatDate(e.date)}</td>
                    <td className="px-6 py-3.5 font-semibold text-gray-800">{e.totalEggs}</td>
                    <td className="px-6 py-3.5 text-red-500">{e.damagedEggs}</td>
                  </tr>
                ))}
                {flock.eggProductions.length === 0 && <tr><td colSpan={3} className="px-6 py-8 text-center text-gray-400 text-sm">No production records yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mortality Registry Log */}
        <div className="section-card">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-base font-semibold text-gray-900">Mortality Ledger</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead><tr className="border-b border-gray-100 bg-gray-50/50 text-[10px] uppercase font-bold text-gray-400">
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Dead count</th>
                <th className="px-6 py-3">Reason</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr></thead>
              <tbody>
                {flock.mortalityLogs.slice(0, 8).map(m => (
                  <tr key={m.id} className="border-b border-gray-50 table-row-hover text-sm">
                    <td className="px-6 py-3.5 text-gray-600">{formatDate(m.date)}</td>
                    <td className="px-6 py-3.5 font-bold text-red-600">{m.count} birds</td>
                    <td className="px-6 py-3.5 text-gray-500">{m.reason || '—'}</td>
                    <td className="px-6 py-3.5 text-right">
                      <button 
                        onClick={() => handleDeleteMortality(m.id)}
                        className="p-1 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {flock.mortalityLogs.length === 0 && <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-400 text-sm">No mortality records yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Register Mortality Modal */}
      <AnimatePresence>
        {showMortalityModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-gray-100">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-stone-50">
                <h3 className="font-bold text-gray-900 flex items-center gap-2 text-base">
                  <Skull className="w-5 h-5 text-red-600" /> Log Flock Mortality
                </h3>
                <button onClick={() => setShowMortalityModal(false)} className="text-gray-400 hover:text-gray-600 text-xl font-medium">&times;</button>
              </div>

              <form onSubmit={handleLogMortality} className="p-6 space-y-4">
                <div>
                  <label className="label">Date of Mortality Incident</label>
                  <input 
                    type="date" 
                    value={mortalityForm.date} 
                    onChange={(e) => setMortalityForm({ ...mortalityForm, date: e.target.value })} 
                    className="input-field" 
                    required 
                  />
                </div>

                <div>
                  <label className="label">Number of Dead Birds</label>
                  <input 
                    type="number" 
                    value={mortalityForm.count} 
                    onChange={(e) => setMortalityForm({ ...mortalityForm, count: e.target.value })} 
                    className="input-field" 
                    min="1" 
                    max={flock.currentQuantity}
                    required 
                    placeholder="e.g. 5"
                  />
                  <p className="text-[10px] text-gray-400 mt-1">Flock limit: {flock.currentQuantity} remaining birds.</p>
                </div>

                <div>
                  <label className="label">Reason / Symptoms (Optional)</label>
                  <textarea 
                    value={mortalityForm.reason} 
                    onChange={(e) => setMortalityForm({ ...mortalityForm, reason: e.target.value })} 
                    placeholder="e.g. Heat stress, suspected coccidiosis" 
                    className="input-field min-h-[80px]"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setShowMortalityModal(false)} className="px-4 py-2 border border-gray-200 text-gray-700 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors">Cancel</button>
                  <button type="submit" disabled={savingMortality} className="btn-primary bg-red-600 hover:bg-red-700 text-white py-2 px-5">
                    {savingMortality ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Log Deaths'}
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
