'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  ShieldAlert,
  Calendar,
  HeartPulse,
  Syringe,
  Pill,
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  Loader2,
  RefreshCw,
  Search,
  Skull,
  DollarSign,
} from 'lucide-react'
import { toast } from 'sonner'
import { formatDate, formatCurrency } from '@/lib/utils'

interface Vaccination {
  id: string
  flockId: string
  date: string
  vaccineName: string
  dose: string | null
  withdrawalDays: number
  notes: string | null
  flock: { name: string }
}

interface Medication {
  id: string
  flockId: string
  date: string
  medicine: string
  dose: string | null
  withdrawalDays: number
  notes: string | null
  flock: { name: string,currentQuantity:number }
}

interface DiseaseReport {
  id: string
  flockId: string
  date: string
  disease: string
  affectedCount: number
  resolved: boolean
  notes: string | null
  flock: { name: string }
}

interface Flock {
  id: string
  name: string
  currentQuantity: number
}

export default function HealthPage() {
  const [vaccinations, setVaccinations] = useState<Vaccination[]>([])
  const [medications, setMedications] = useState<Medication[]>([])
  const [diseases, setDiseases] = useState<DiseaseReport[]>([])
  const [mortalityLogs, setMortalityLogs] = useState<any[]>([])
  const [flocks, setFlocks] = useState<Flock[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'vaccines' | 'meds' | 'diseases' | 'withdrawals' | 'mortality'>('vaccines')
  const [healthExpenses, setHealthExpenses] = useState<any[]>([])
  const [totalHealthExpenses, setTotalHealthExpenses] = useState(0)

  // Modal
  const [showModal, setShowModal] = useState<null | 'vaccine' | 'medicine' | 'disease' | 'mortality'>(null)

  // Filters
  const [selectedFlock, setSelectedFlock] = useState('')

  // Form states
  const [formFlockId, setFormFlockId] = useState('')
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0])
  const [formName, setFormName] = useState('')
  const [formDose, setFormDose] = useState('')
  const [formWithdrawal, setFormWithdrawal] = useState('0')
  const [formCost, setFormCost] = useState('')
  const [formNotes, setFormNotes] = useState('')
  const [formQty, setFormQty] = useState('1') // for affectedCount
  const [submitting, setSubmitting] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      let url = '/api/health'
      if (selectedFlock) url += `?flockId=${selectedFlock}`
      const res = await fetch(url)
      const data = await res.json()
      if (res.ok) {
        setVaccinations(data.vaccinations)
        setMedications(data.medications)
        setDiseases(data.diseases)
      } else {
        toast.error(data.error || 'Failed to load records')
      }

      let mortUrl = '/api/flocks/mortality'
      if (selectedFlock) mortUrl += `?flockId=${selectedFlock}`
      const mortRes = await fetch(mortUrl)
      const mortData = await mortRes.json()
      if (mortRes.ok) {
        setMortalityLogs(mortData)
      }

      const healthRes = await fetch('/api/finance')
      const healthData = await healthRes.json()
      if (healthRes.ok) {
        setHealthExpenses(healthData.healthExpenses || [])
        setTotalHealthExpenses(healthData.totalHealthExpenses || 0)
      }
    } catch {
      toast.error('Connection error')
    } finally {
      setLoading(false)
    }
  }

  const fetchFlocks = async () => {
    try {
      const res = await fetch('/api/flocks')
      const data = await res.json()
      if (res.ok) {
        setFlocks(data.filter((f: any) => f.status !== 'COMPLETED' && f.status !== 'SOLD'))
      }
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    fetchFlocks()
  }, [])

  useEffect(() => {
    fetchData()
  }, [selectedFlock])

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formFlockId || !formDate || (!formName && showModal !== 'mortality')) {
      toast.error('Required fields are missing')
      return
    }

    setSubmitting(true)
    try {
      if (showModal as any === 'mortality') {
        const res = await fetch('/api/flocks/mortality', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            flockId: formFlockId,
            date: formDate,
            count: parseInt(formQty),
            reason: formNotes,
          })
        })
        const data = await res.json()
        if (res.ok) {
          toast.success('Mortality registered successfully')
          setShowModal(null)
          setFormNotes('')
          setFormQty('1')
          fetchData()
        } else {
          toast.error(data.error || 'Failed to save record')
        }
        setSubmitting(false)
        return
      }

      let payload: any = {
        flockId: formFlockId,
        date: formDate,
        notes: formNotes,
      }

      if (showModal === 'vaccine') {
        payload.action = 'vaccination'
        payload.vaccineName = formName
        payload.dose = formDose
        payload.withdrawalDays = formWithdrawal
        if (formCost) payload.cost = parseFloat(formCost)
      } else if (showModal === 'medicine') {
        payload.action = 'medication'
        payload.medicine = formName
        payload.dose = formDose
        payload.withdrawalDays = formWithdrawal
        if (formCost) payload.cost = parseFloat(formCost)
      } else if (showModal === 'disease') {
        payload.action = 'disease'
        payload.disease = formName
        payload.affectedCount = formQty
        payload.resolved = false
      }

      const res = await fetch('/api/health', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (res.ok) {
        toast.success('Record saved successfully')
        setShowModal(null)
        // Reset form
        setFormName('')
        setFormDose('')
        setFormWithdrawal('0')
        setFormNotes('')
        setFormQty('1')
        fetchData()
      } else {
        toast.error(data.error || 'Failed to save record')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSubmitting(false)
    }
  }

  const toggleDiseaseResolve = async (id: string, currentStatus: boolean) => {
    try {
      const res = await fetch('/api/health', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'resolve_disease',
          id,
          resolved: !currentStatus,
        }),
      })

      if (res.ok) {
        toast.success(currentStatus ? 'Marked as active' : 'Marked as resolved')
        fetchData()
      } else {
        toast.error('Failed to update status')
      }
    } catch {
      toast.error('Connection error')
    }
  }

  // Calculate Active Withdrawal Alerts
  const now = new Date()
  now.setHours(0, 0, 0, 0)

  const activeWithdrawals = [
    ...medications.map((m) => {
      const date = new Date(m.date)
      const endDate = new Date(date)
      endDate.setDate(endDate.getDate() + m.withdrawalDays)
      return {
        type: 'Medication',
        item: m.medicine,
        flockName: m.flock.name,
        date: m.date,
        withdrawalDays: m.withdrawalDays,
        endDate,
        isActive: endDate > now,
      }
    }),
    ...vaccinations.map((v) => {
      const date = new Date(v.date)
      const endDate = new Date(date)
      endDate.setDate(endDate.getDate() + v.withdrawalDays)
      return {
        type: 'Vaccine',
        item: v.vaccineName,
        flockName: v.flock.name,
        date: v.date,
        withdrawalDays: v.withdrawalDays,
        endDate,
        isActive: endDate > now,
      }
    }),
  ]
    .filter((w) => w.isActive && w.withdrawalDays > 0)
    .sort((a, b) => a.endDate.getTime() - b.endDate.getTime())

  // Quick count calculations
  const activeIssues = diseases.filter((d) => !d.resolved).reduce((sum, d) => sum + d.affectedCount, 0)

  return (
    <div className="space-y-6">
      {/* Top action row */}
      <div className="flex flex-row flex-wrap sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">
            Monitor vaccinations, medicines, disease incidents, and withdrawal limits.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              if (flocks.length === 0) {
                toast.error('Please create a flock first!')
                return
              }
              setFormFlockId(flocks[0].id)
              setFormWithdrawal('0')
              setShowModal('vaccine')
            }}
            className="px-3.5 py-2 border border-gray-200 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors flex items-center gap-1.5"
          >
            <Syringe className="w-4 h-4 text-green-600" />
            Log Vaccine
          </button>
          <button
            onClick={() => {
              if (flocks.length === 0) {
                toast.error('Please create a flock first!')
                return
              }
              setFormFlockId(flocks[0].id)
              setFormWithdrawal('3') // default withdrawal suggestion
              setShowModal('medicine')
            }}
            className="px-3.5 py-2 border border-gray-200 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors flex items-center gap-1.5"
          >
            <Pill className="w-4 h-4 text-blue-600" />
            Log Medicine
          </button>
          <button
            onClick={() => {
              if (flocks.length === 0) {
                toast.error('Please create a flock first!')
                return
              }
              setFormFlockId(flocks[0].id)
              setFormQty('1')
              setShowModal('mortality' as any)
            }}
            className="px-3.5 py-2 border border-gray-200 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors flex items-center gap-1.5"
          >
            <Skull className="w-4 h-4 text-red-500" />
            Log Mortality
          </button>
          <button
            onClick={() => {
              if (flocks.length === 0) {
                toast.error('Please create a flock first!')
                return
              }
              setFormFlockId(flocks[0].id)
              setShowModal('disease')
            }}
            className="btn-primary flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white"
          >
            <ShieldAlert className="w-4 h-4" />
            Report Disease
          </button>
        </div>
      </div>

      {/* Health Overview KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
              <Syringe className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{vaccinations.length}</p>
              <p className="text-xs text-gray-500">Vaccinations Administered</p>
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <Pill className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{medications.length}</p>
              <p className="text-xs text-gray-500">Treatments Logged</p>
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
              <Activity className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{activeIssues}</p>
              <p className="text-xs text-gray-500">Currently Sick Birds</p>
            </div>
          </div>
        </div>

        <div className={`kpi-card ${activeWithdrawals.length > 0 ? 'bg-red-50/50 border-red-200' : ''}`}>
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${activeWithdrawals.length > 0 ? 'bg-red-100' : 'bg-green-100'
                }`}
            >
              {activeWithdrawals.length > 0 ? (
                <AlertTriangle className="w-5 h-5 text-red-600 animate-pulse" />
              ) : (
                <CheckCircle className="w-5 h-5 text-green-600" />
              )}
            </div>
            <div>
              <p className={`text-2xl font-bold ${activeWithdrawals.length > 0 ? 'text-red-700' : 'text-gray-900'}`}>
                {activeWithdrawals.length}
              </p>
              <p className="text-xs text-gray-500">Active Withdrawal Alerts</p>
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalHealthExpenses)}</p>
              <p className="text-xs text-gray-500">Health Expenses</p>
            </div>
          </div>
        </div>
      </div>

      {/* Critical Warnings for Withdrawal periods */}
      {activeWithdrawals.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-50 border border-red-200 rounded-2xl p-4 flex gap-3 text-red-800"
        >
          <AlertTriangle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-bold text-sm">Critical Health Notice: Withdrawal Period Active!</h4>
            <p className="text-xs leading-relaxed">
              Birds in the following treatment groups must NOT be harvested, sold, or have their eggs sold for food
              consumption until the withdrawal date is complete.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 pt-2 border-t border-red-100">
              {activeWithdrawals.map((w, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs bg-white/70 py-1.5 px-3 rounded-lg border border-red-100">
                  <Clock className="w-3.5 h-3.5 text-red-500 shrink-0" />
                  <span>
                    <strong>{w.flockName}</strong>: {w.item} ({w.type}). Safe on{' '}
                    <strong>{w.endDate.toLocaleDateString()}</strong>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* Filter and navigation tabs */}
      <div className="section-card p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Tabs */}
        <div className="flex bg-gray-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('vaccines')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${activeTab === 'vaccines' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'
              }`}
          >
            Vaccinations
          </button>
          <button
            onClick={() => setActiveTab('meds')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${activeTab === 'meds' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'
              }`}
          >
            Medication Logs
          </button>
          <button
            onClick={() => setActiveTab('diseases')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${activeTab === 'diseases' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'
              }`}
          >
            Diseases ({diseases.filter((d) => !d.resolved).length})
          </button>
          <button
            onClick={() => setActiveTab('withdrawals')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${activeTab === 'withdrawals' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'
              }`}
          >
            Withdrawals List
          </button>
          <button
            onClick={() => setActiveTab('mortality')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${activeTab === 'mortality' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'
              }`}
          >
            Mortality Logs ({mortalityLogs.length})
          </button>
        </div>

        {/* Flock Filter */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <span className="text-xs text-gray-500 font-semibold whitespace-nowrap">Flock Filter:</span>
          <select
            value={selectedFlock}
            onChange={(e) => setSelectedFlock(e.target.value)}
            className="input-field py-1.5 px-3 text-xs w-40"
          >
            <option value="">All Flocks</option>
            {flocks.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
          <button
            onClick={fetchData}
            className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors flex items-center justify-center"
          >
            <RefreshCw className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>

      {/* Main Table view based on tab */}
      <div className="section-card overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-500">
            <Loader2 className="w-8 h-8 animate-spin text-green-600 mb-2" />
            <span>Loading health records...</span>
          </div>
        ) : (
          <div>
            {activeTab === 'vaccines' && (
              <div className="overflow-x-auto">
                {vaccinations.length === 0 ? (
                  <div className="text-center py-16 text-gray-500">
                    <Syringe className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-base font-medium">No vaccination records found</p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        <th className="py-4 px-6">Date</th>
                        <th className="py-4 px-6">Flock</th>
                        <th className="py-4 px-6">Vaccine Name</th>
                        <th className="py-4 px-6">Dose</th>
                        <th className="py-4 px-6">Withdrawal (Days)</th>
                        <th className="py-4 px-6">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                      {vaccinations.map((v) => (
                        <tr key={v.id} className="hover:bg-gray-50/50">
                          <td className="py-3.5 px-6 font-medium text-gray-900">{formatDate(v.date)}</td>
                          <td className="py-3.5 px-6">{v.flock.name}</td>
                          <td className="py-3.5 px-6 font-semibold text-green-700">{v.vaccineName}</td>
                          <td className="py-3.5 px-6">{v.dose || '—'}</td>
                          <td className="py-3.5 px-6 font-medium">{v.withdrawalDays} days</td>
                          <td className="py-3.5 px-6 text-gray-400 text-xs truncate max-w-xs">{v.notes || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {activeTab === 'meds' && (
              <div className="overflow-x-auto">
                {medications.length === 0 ? (
                  <div className="text-center py-16 text-gray-500">
                    <Pill className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-base font-medium">No medication records found</p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        <th className="py-4 px-6">Date</th>
                        <th className="py-4 px-6">Flock</th>
                        <th className="py-4 px-6">Medicine</th>
                        <th className="py-4 px-6">Dose</th>
                        <th className="py-4 px-6">Withdrawal (Days)</th>
                        <th className="py-4 px-6">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                      {medications.map((m) => (
                        <tr key={m.id} className="hover:bg-gray-50/50">
                          <td className="py-3.5 px-6 font-medium text-gray-900">{formatDate(m.date)}</td>
                          <td className="py-3.5 px-6">{m.flock.name}</td>
                          <td className="py-3.5 px-6 font-semibold text-blue-700">{m.medicine}</td>
                          <td className="py-3.5 px-6">{m.dose || '—'}</td>
                          <td className="py-3.5 px-6 font-medium text-red-600">{m.withdrawalDays} days</td>
                          <td className="py-3.5 px-6 text-gray-400 text-xs truncate max-w-xs">{m.notes || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {activeTab === 'diseases' && (
              <div className="overflow-x-auto">
                {diseases.length === 0 ? (
                  <div className="text-center py-16 text-gray-500">
                    <Activity className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-base font-medium">No disease reports logged</p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        <th className="py-4 px-6">Date</th>
                        <th className="py-4 px-6">Flock</th>
                        <th className="py-4 px-6">Disease Reported</th>
                        <th className="py-4 px-6">Birds Affected</th>
                        <th className="py-4 px-6">Status</th>
                        <th className="py-4 px-6">Notes</th>
                        <th className="py-4 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                      {diseases.map((d) => (
                        <tr key={d.id} className="hover:bg-gray-50/50">
                          <td className="py-3.5 px-6 font-medium text-gray-900">{formatDate(d.date)}</td>
                          <td className="py-3.5 px-6">{d.flock.name}</td>
                          <td className="py-3.5 px-6 font-semibold text-red-700">{d.disease}</td>
                          <td className="py-3.5 px-6 font-semibold">{d.affectedCount} birds</td>
                          <td className="py-3.5 px-6">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-semibold ${d.resolved ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                }`}
                            >
                              {d.resolved ? 'Resolved' : 'Active'}
                            </span>
                          </td>
                          <td className="py-3.5 px-6 text-gray-400 text-xs truncate max-w-xs">{d.notes || '—'}</td>
                          <td className="py-3.5 px-6 text-right">
                            <button
                              onClick={() => toggleDiseaseResolve(d.id, d.resolved)}
                              className="text-xs text-green-700 hover:text-green-800 font-semibold bg-green-50 px-2.5 py-1 rounded-lg border border-green-200"
                            >
                              {d.resolved ? 'Mark Sick' : 'Mark Resolved'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {activeTab === 'withdrawals' && (
              <div className="overflow-x-auto">
                {activeWithdrawals.length === 0 ? (
                  <div className="text-center py-16 text-gray-500">
                    <CheckCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-base font-medium">All flocks clear!</p>
                    <p className="text-xs text-gray-400 mt-1">No active withdrawal periods currently flagged.</p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        <th className="py-4 px-6">Flock</th>
                        <th className="py-4 px-6">Trigger Event</th>
                        <th className="py-4 px-6">Administered Date</th>
                        <th className="py-4 px-6">Period Duration</th>
                        <th className="py-4 px-6">Safe / Release Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                      {activeWithdrawals.map((w, index) => (
                        <tr key={index} className="hover:bg-red-50/10">
                          <td className="py-3.5 px-6 font-bold text-gray-900">{w.flockName}</td>
                          <td className="py-3.5 px-6 font-medium text-red-700">
                            {w.item} ({w.type})
                          </td>
                          <td className="py-3.5 px-6">{formatDate(w.date)}</td>
                          <td className="py-3.5 px-6">{w.withdrawalDays} days</td>
                          <td className="py-3.5 px-6 font-semibold text-emerald-600">{formatDate(w.endDate)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
            {activeTab === 'mortality' && (
              <div className="overflow-x-auto">
                {mortalityLogs.length === 0 ? (
                  <div className="text-center py-16 text-gray-500">
                    <Skull className="w-12 h-12 text-gray-300 mx-auto mb-3 animate-pulse" />
                    <p className="text-base font-medium">No mortality records logged</p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        <th className="py-4 px-6">Date</th>
                        <th className="py-4 px-6">Flock</th>
                        <th className="py-4 px-6">Quantity</th>
                        <th className="py-4 px-6">Reason / Symptoms</th>
                        <th className="py-4 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                      {mortalityLogs.map((m) => (
                        <tr key={m.id} className="hover:bg-gray-50/50">
                          <td className="py-3.5 px-6 font-medium text-gray-900">{formatDate(m.date)}</td>
                          <td className="py-3.5 px-6 font-semibold">{m.flock.name}</td>
                          <td className="py-3.5 px-6 font-bold text-red-600">{m.count} birds</td>
                          <td className="py-3.5 px-6 text-gray-500 text-xs">{m.reason || '—'}</td>
                          <td className="py-3.5 px-6 text-right">
                            <button
                              onClick={async () => {
                                if (!confirm('Are you sure you want to delete this log? This reverts the flock bird count.')) return
                                const res = await fetch(`/api/flocks/mortality?id=${m.id}`, { method: 'DELETE' })
                                if (res.ok) {
                                  toast.success('Mortality record deleted and flock size restored')
                                  fetchData()
                                } else {
                                  toast.error('Failed to delete log')
                                }
                              }}
                              className="text-xs text-red-600 hover:text-red-700 font-semibold bg-red-50 px-2.5 py-1 rounded-lg border border-red-200"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal Dialog */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-gray-100"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-stone-50">
                <h3 className="font-bold text-gray-900 flex items-center gap-2 text-base">
                  {showModal === 'vaccine' && <Syringe className="w-5 h-5 text-green-600" />}
                  {showModal === 'medicine' && <Pill className="w-5 h-5 text-blue-600" />}
                  {showModal === 'disease' && <ShieldAlert className="w-5 h-5 text-red-600" />}
                  {showModal as any === 'mortality' && <Skull className="w-5 h-5 text-red-500" />}
                  {showModal === 'vaccine' && 'Log Vaccination'}
                  {showModal === 'medicine' && 'Log Medication / Treatment'}
                  {showModal === 'disease' && 'Report Disease / Sick Birds'}
                  {showModal as any === 'mortality' && 'Register Flock Mortality'}
                </h3>
                <button
                  onClick={() => setShowModal(null)}
                  className="text-gray-400 hover:text-gray-600 text-xl font-medium"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
                <div>
                  <label className="label">Select Flock</label>
                  <select
                    value={formFlockId}
                    onChange={(e) => setFormFlockId(e.target.value)}
                    className="input-field"
                    required
                  >
                    {flocks.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}-({f.currentQuantity})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Date Administered / Observed</label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="input-field"
                    required
                  />
                </div>

                {showModal !== 'mortality' && (
                  <div>
                    <label className="label">
                      {showModal === 'vaccine' && 'Vaccine Name'}
                      {showModal === 'medicine' && 'Medicine Name'}
                      {showModal === 'disease' && 'Disease / Symptom'}
                    </label>
                    <input
                      type="text"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder={
                        showModal === 'vaccine'
                          ? 'e.g. Gumboro, Newcastle'
                          : showModal === 'medicine'
                            ? 'e.g. Tylosin, Amostin'
                            : 'e.g. Coccidiosis, Influenza'
                      }
                      className="input-field"
                      required
                    />
                  </div>
                )}

                 {showModal !== 'disease' && showModal !== 'mortality' && (
                   <div className="grid grid-cols-2 gap-4">
                     <div>
                       <label className="label">Dose / Method</label>
                       <input
                         type="text"
                         value={formDose}
                         onChange={(e) => setFormDose(e.target.value)}
                         placeholder="e.g. 0.5ml / Oral"
                         className="input-field"
                       />
                     </div>
                     <div>
                       <label className="label">Withdrawal (Days)</label>
                       <input
                         type="number"
                         value={formWithdrawal}
                         onChange={(e) => setFormWithdrawal(e.target.value)}
                         className="input-field"
                         min="0"
                         required
                       />
                     </div>
                   </div>
                 )}

                 {showModal !== 'disease' && showModal !== 'mortality' && (
                   <div>
                     <label className="label">Cost ($)</label>
                     <input
                       type="number"
                       value={formCost}
                       onChange={(e) => setFormCost(e.target.value)}
                       placeholder="e.g. 25.00"
                       className="input-field"
                       min="0"
                       step="0.01"
                     />
                   </div>
                 )}

                 {showModal === 'disease' && (
                   <div className="grid grid-cols-2 gap-4">
                     <div>
                       <label className="label">Number of Birds Affected</label>
                       <input
                         type="number"
                         value={formQty}
                         onChange={(e) => setFormQty(e.target.value)}
                         className="input-field"
                         min="1"
                         required
                       />
                     </div>
                     <div>
                       <label className="label">Cost ($)</label>
                       <input
                         type="number"
                         value={formCost}
                         onChange={(e) => setFormCost(e.target.value)}
                         placeholder="e.g. 100.00"
                         className="input-field"
                         min="0"
                         step="0.01"
                       />
                     </div>
                   </div>
                 )}

                 {showModal as any === 'mortality' && (
                   <div className="grid grid-cols-2 gap-4">
                     <div>
                       <label className="label">Number of Dead Birds</label>
                       <input
                         type="number"
                         value={formQty}
                         onChange={(e) => setFormQty(e.target.value)}
                         className="input-field"
                         min="1"
                         required
                       />
                     </div>
                     <div>
                       <label className="label">Cost ($)</label>
                       <input
                         type="number"
                         value={formCost}
                         onChange={(e) => setFormCost(e.target.value)}
                         placeholder="e.g. 50.00"
                         className="input-field"
                         min="0"
                         step="0.01"
                       />
                     </div>
                   </div>
                 )}

                <div>
                  <label className="label">
                    {showModal as any === 'mortality' ? 'Reason / Symptoms' : 'Notes / Observations'}
                  </label>
                  <textarea
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    placeholder={showModal as any === 'mortality' ? 'e.g. Heat stress, coccidiosis symptoms' : 'Provide any extra details here...'}
                    className="input-field min-h-[70px] py-2"
                  ></textarea>
                </div>

                {showModal !== 'disease' && parseInt(formWithdrawal) > 0 && (
                  <div className="bg-red-50/50 rounded-xl p-3 text-xs text-red-800">
                    ⚠️ Setting a withdrawal period locks egg/meat sales for this flock for {formWithdrawal} days.
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(null)}
                    className="px-4 py-2 border border-gray-200 text-gray-700 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className={`btn-primary py-2 px-5 ${showModal === 'disease' ? 'bg-red-600 hover:bg-red-700' : ''}`}
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Record'}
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
