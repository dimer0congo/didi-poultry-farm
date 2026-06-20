'use client'

import { Plus, CheckCircle2, Circle, Clock, Search, Calendar } from 'lucide-react'
import { format, isPast, isToday } from 'date-fns'
import { useEffect, useState } from 'react'

interface Task {
  id: string
  title: string
  description: string | null
  frequency: string
  status: string
  dueDate: string | null
  assignedTo: { id: string, name: string } | null
  createdAt: string
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ title: '', description: '', frequency: 'ONCE', dueDate: '', assignedToId: '' })
  const [submitting, setSubmitting] = useState(false)
  const [users, setUsers] = useState<{ id: string, name: string }[]>([])
  const [searchQuery, setSearchQuery] = useState('')

  const fetchTasks = async () => {
    try {
      const res = await fetch('/api/tasks')
      if (!res.ok) throw new Error('Failed to fetch')
      const data = await res.json()
      setTasks(data)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users')
      if (res.ok) {
        const data = await res.json()
        setUsers(data)
      }
    } catch (e) {
      console.error('Failed to fetch users', e)
    }
  }

  useEffect(() => {
    fetchTasks()
    fetchUsers()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })
      if (!res.ok) throw new Error('Failed to create task')
      await fetchTasks()
      setShowModal(false)
      setForm({ title: '', description: '', frequency: 'ONCE', dueDate: '', assignedToId: '' })
    } catch (e: any) {
      alert(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  const toggleStatus = async (task: Task) => {
    const newStatus = task.status === 'PENDING' ? 'COMPLETED' : 'PENDING'
    setTasks(tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t))
    try {
      const res = await fetch('/api/tasks', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: task.id, status: newStatus })
      })
      if (!res.ok) throw new Error('Failed to update status')
      if (newStatus === 'COMPLETED' && task.frequency !== 'ONCE') {
        fetchTasks()
      }
    } catch (e: any) {
      alert(e.message)
      setTasks(tasks.map(t => t.id === task.id ? { ...t, status: task.status } : t))
    }
  }

  const filteredTasks = tasks.filter(t =>
    t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (t.assignedTo?.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  )

  const pendingTasks = filteredTasks.filter(t => t.status === 'PENDING')
  const completedTasks = filteredTasks.filter(t => t.status === 'COMPLETED')

  if (loading) return <div className="p-6 text-center text-gray-500">Loading tasks...</div>

  return (
    <div className="space-y-6">
      {/* HEADER TOOLBAR */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-4">
          <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> New Task
          </button>
        </div>

        <div className="flex items-center gap-4 flex-1 justify-end">
          <div className="relative w-full max-w-xs hidden sm:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="input-field pl-9 h-9 text-sm"
            />
          </div>
        </div>
      </div>

      {error && <div className="p-4 bg-red-50 text-red-600 rounded-lg border border-red-100 text-sm">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* PENDING TASKS */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col h-[calc(100vh-14rem)]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-500" /> Pending Tasks
            </h3>
            <span className="bg-amber-100 text-amber-700 text-xs font-semibold px-2.5 py-0.5 rounded-full">
              {pendingTasks.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 space-y-3">
            {pendingTasks.length === 0 ? (
              <p className="text-sm text-gray-500 text-center mt-10">No pending tasks. Great job!</p>
            ) : (
              pendingTasks.map(task => (
                <div key={task.id} className="p-4 border border-gray-100 rounded-xl hover:border-amber-200 transition-colors group flex items-start gap-4">
                  <button onClick={() => toggleStatus(task)} className="mt-1 text-gray-300 hover:text-green-500 transition-colors flex-shrink-0">
                    <Circle className="w-6 h-6" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                      <h4 className="font-medium text-gray-900 truncate">{task.title}</h4>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-gray-100 text-gray-600 rounded">
                        {task.frequency}
                      </span>
                    </div>
                    {task.description && <p className="text-sm text-gray-500 mt-1 line-clamp-2">{task.description}</p>}
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {task.dueDate && (
                        <div className={`flex items-center gap-1.5 text-xs font-medium inline-flex px-2 py-1 rounded ${isPast(new Date(task.dueDate)) && !isToday(new Date(task.dueDate))
                            ? 'bg-red-50 text-red-600'
                            : 'bg-amber-50 text-amber-600'
                          }`}>
                          <Calendar className="w-3 h-3" /> Due {format(new Date(task.dueDate), 'MMM d, yyyy')}
                        </div>
                      )}
                      {task.assignedTo && (
                        <div className="text-xs font-medium text-blue-600 bg-blue-50 inline-flex px-2 py-1 rounded">
                          Assigned to: {task.assignedTo.name}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* COMPLETED TASKS */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col h-[calc(100vh-14rem)]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-500" /> Completed
            </h3>
            <span className="bg-green-100 text-green-700 text-xs font-semibold px-2.5 py-0.5 rounded-full">
              {completedTasks.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 space-y-3">
            {completedTasks.length === 0 ? (
              <p className="text-sm text-gray-500 text-center mt-10">No completed tasks yet.</p>
            ) : (
              completedTasks.map(task => (
                <div key={task.id} className="p-4 border border-gray-100 bg-gray-50/50 rounded-xl flex items-start gap-4 opacity-75">
                  <button onClick={() => toggleStatus(task)} className="mt-1 text-green-500 hover:text-gray-400 transition-colors flex-shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-gray-500 line-through truncate">{task.title}</h4>
                    {task.description && <p className="text-sm text-gray-400 mt-1 line-clamp-1">{task.description}</p>}
                    {task.assignedTo && (
                      <p className="text-xs text-gray-400 mt-1">Assigned to: {task.assignedTo.name}</p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ODOO STYLE CREATION MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100 bg-gray-50/50">
              <h3 className="text-lg font-semibold text-gray-900">New Task</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 text-xl font-medium">&times;</button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="label">Task Title</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  className="input-field"
                  placeholder="e.g. Check water lines"
                  autoFocus
                />
              </div>

              <div>
                <label className="label">Description (Optional)</label>
                <textarea
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  className="input-field min-h-[80px] py-2"
                  placeholder="Additional details..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Frequency</label>
                  <select
                    value={form.frequency}
                    onChange={e => setForm({ ...form, frequency: e.target.value })}
                    className="input-field"
                  >
                    <option value="ONCE">Once</option>
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                  </select>
                </div>
                <div>
                  <label className="label">Assign To</label>
                  <select
                    value={form.assignedToId}
                    onChange={e => setForm({ ...form, assignedToId: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Unassigned</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="label">Due Date (Optional)</label>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={e => setForm({ ...form, dueDate: e.target.value })}
                  className="input-field"
                />
              </div>
            </form>

            <div className="p-4 border-t border-gray-100 flex justify-end gap-3">
              <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" onClick={handleSubmit} disabled={submitting} className="btn-primary">
                {submitting ? 'Creating...' : 'Create Task'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
