'use client'

import { useEffect, useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus, Search, Pin, PinOff, Pencil, Trash2,
  StickyNote, Calendar, Filter, X, ChevronRight,
  BookOpen, Wheat, HeartPulse, DollarSign, AlertTriangle, Layers
} from 'lucide-react'
import { format, isToday, isYesterday, isThisWeek } from 'date-fns'

interface Note {
  id: string
  title: string
  content: string
  category: string
  color: string
  pinned: boolean
  createdAt: string
  updatedAt: string
  author: { id: string; name: string }
}

const CATEGORIES = [
  { value: 'ALL', label: 'All Notes', icon: Layers },
  { value: 'GENERAL', label: 'General', icon: StickyNote },
  { value: 'FLOCK', label: 'Flock', icon: BookOpen },
  { value: 'FEED', label: 'Feed', icon: Wheat },
  { value: 'HEALTH', label: 'Health', icon: HeartPulse },
  { value: 'FINANCE', label: 'Finance', icon: DollarSign },
  { value: 'IMPORTANT', label: 'Important', icon: AlertTriangle },
]

const COLORS = [
  { value: 'default', label: 'Default', bg: 'bg-white', border: 'border-gray-100', accent: 'bg-gray-50', ring: 'ring-gray-300' },
  { value: 'green', label: 'Green', bg: 'bg-emerald-50/60', border: 'border-emerald-200/60', accent: 'bg-emerald-100/50', ring: 'ring-emerald-400' },
  { value: 'blue', label: 'Blue', bg: 'bg-blue-50/60', border: 'border-blue-200/60', accent: 'bg-blue-100/50', ring: 'ring-blue-400' },
  { value: 'amber', label: 'Amber', bg: 'bg-amber-50/60', border: 'border-amber-200/60', accent: 'bg-amber-100/50', ring: 'ring-amber-400' },
  { value: 'red', label: 'Red', bg: 'bg-red-50/60', border: 'border-red-200/60', accent: 'bg-red-100/50', ring: 'ring-red-400' },
  { value: 'purple', label: 'Purple', bg: 'bg-purple-50/60', border: 'border-purple-200/60', accent: 'bg-purple-100/50', ring: 'ring-purple-400' },
]

const CATEGORY_BADGE: Record<string, { bg: string; text: string }> = {
  GENERAL: { bg: 'bg-gray-100', text: 'text-gray-600' },
  FLOCK: { bg: 'bg-teal-100', text: 'text-teal-700' },
  FEED: { bg: 'bg-amber-100', text: 'text-amber-700' },
  HEALTH: { bg: 'bg-rose-100', text: 'text-rose-700' },
  FINANCE: { bg: 'bg-blue-100', text: 'text-blue-700' },
  IMPORTANT: { bg: 'bg-red-100', text: 'text-red-700' },
}

function getColorClasses(colorValue: string) {
  return COLORS.find(c => c.value === colorValue) || COLORS[0]
}

function formatRelativeDate(dateStr: string): string {
  const d = new Date(dateStr)
  if (isToday(d)) return `Today at ${format(d, 'h:mm a')}`
  if (isYesterday(d)) return `Yesterday at ${format(d, 'h:mm a')}`
  if (isThisWeek(d)) return format(d, 'EEEE, h:mm a')
  return format(d, 'MMM d, yyyy')
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('ALL')
  const [showModal, setShowModal] = useState(false)
  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [expandedNote, setExpandedNote] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({ title: '', content: '', category: 'GENERAL', color: 'default' })
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const fetchNotes = async () => {
    try {
      const params = new URLSearchParams()
      if (activeCategory !== 'ALL') params.set('category', activeCategory)
      if (searchQuery) params.set('search', searchQuery)
      const res = await fetch(`/api/notes?${params}`)
      if (!res.ok) throw new Error('Failed to fetch')
      const data = await res.json()
      setNotes(data)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Unknown error'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setLoading(true)
    fetchNotes()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCategory])

  useEffect(() => {
    const t = setTimeout(() => { fetchNotes() }, 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery])

  const openCreate = () => {
    setEditingNote(null)
    setForm({ title: '', content: '', category: 'GENERAL', color: 'default' })
    setShowModal(true)
  }

  const openEdit = (note: Note) => {
    setEditingNote(note)
    setForm({ title: note.title, content: note.content, category: note.category, color: note.color })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) return
    setSubmitting(true)
    try {
      const url = '/api/notes'
      const method = editingNote ? 'PUT' : 'POST'
      const body = editingNote ? { id: editingNote.id, ...form } : form
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error('Failed to save note')
      await fetchNotes()
      setShowModal(false)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Unknown error'
      alert(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const togglePin = async (note: Note) => {
    setNotes(notes.map(n => n.id === note.id ? { ...n, pinned: !n.pinned } : n))
    try {
      const res = await fetch('/api/notes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: note.id, pinned: !note.pinned }),
      })
      if (!res.ok) throw new Error('Failed')
      await fetchNotes()
    } catch {
      setNotes(notes.map(n => n.id === note.id ? { ...n, pinned: note.pinned } : n))
    }
  }

  const deleteNote = async (id: string) => {
    setNotes(notes.filter(n => n.id !== id))
    setDeleteConfirm(null)
    try {
      const res = await fetch(`/api/notes?id=${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed')
    } catch {
      await fetchNotes()
    }
  }

  const pinnedNotes = notes.filter(n => n.pinned)
  const unpinnedNotes = notes.filter(n => !n.pinned)
  const today = new Date()

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <ChevronRight className="w-3.5 h-3.5" />
            <span>Notes</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Daily Notes</h1>
          <p className="text-sm text-gray-500 mt-0.5 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            {format(today, 'EEEE, MMMM d, yyyy')}
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2 self-start sm:self-auto">
          <Plus className="w-4 h-4" /> New Note
        </button>
      </div>

      {/* TOOLBAR */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          {/* Category pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 w-full sm:w-auto scrollbar-hide">
            {CATEGORIES.map(cat => {
              const Icon = cat.icon
              const isActive = activeCategory === cat.value
              return (
                <button
                  key={cat.value}
                  onClick={() => setActiveCategory(cat.value)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150 ${
                    isActive
                      ? 'bg-green-600 text-white shadow-sm'
                      : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {cat.label}
                </button>
              )
            })}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              ref={searchRef}
              type="text"
              placeholder="Search notes..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="input-field pl-9 h-9 text-sm"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {error && <div className="p-4 bg-red-50 text-red-600 rounded-lg border border-red-100 text-sm">{error}</div>}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-2/3 mb-3" />
              <div className="h-3 bg-gray-100 rounded w-full mb-2" />
              <div className="h-3 bg-gray-100 rounded w-4/5" />
            </div>
          ))}
        </div>
      ) : notes.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-16 text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-green-50 flex items-center justify-center mb-4">
            <StickyNote className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">No notes yet</h3>
          <p className="text-sm text-gray-500 mb-6 max-w-sm mx-auto">
            Start documenting your daily observations, feed changes, health checks, and important reminders.
          </p>
          <button onClick={openCreate} className="btn-primary inline-flex items-center gap-2">
            <Plus className="w-4 h-4" /> Create Your First Note
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* PINNED SECTION */}
          {pinnedNotes.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Pin className="w-4 h-4 text-green-600" />
                <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Pinned</h2>
                <span className="text-xs text-gray-400">({pinnedNotes.length})</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {pinnedNotes.map(note => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    expanded={expandedNote === note.id}
                    onToggleExpand={() => setExpandedNote(expandedNote === note.id ? null : note.id)}
                    onPin={() => togglePin(note)}
                    onEdit={() => openEdit(note)}
                    onDelete={() => setDeleteConfirm(note.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ALL NOTES */}
          {unpinnedNotes.length > 0 && (
            <div>
              {pinnedNotes.length > 0 && (
                <div className="flex items-center gap-2 mb-3">
                  <StickyNote className="w-4 h-4 text-gray-400" />
                  <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Recent</h2>
                  <span className="text-xs text-gray-400">({unpinnedNotes.length})</span>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {unpinnedNotes.map(note => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    expanded={expandedNote === note.id}
                    onToggleExpand={() => setExpandedNote(expandedNote === note.id ? null : note.id)}
                    onPin={() => togglePin(note)}
                    onEdit={() => openEdit(note)}
                    onDelete={() => setDeleteConfirm(note.id)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* CREATE/EDIT MODAL */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.15 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100 bg-gray-50/50">
                <h3 className="text-lg font-semibold text-gray-900">
                  {editingNote ? 'Edit Note' : 'New Note'}
                </h3>
                <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 text-xl font-medium">&times;</button>
              </div>

              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
                {/* Title */}
                <div>
                  <label className="label">Title</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                    className="input-field text-lg font-medium"
                    placeholder="e.g. Morning flock inspection"
                    autoFocus
                  />
                </div>

                {/* Content */}
                <div>
                  <label className="label">Content</label>
                  <textarea
                    value={form.content}
                    onChange={e => setForm({ ...form, content: e.target.value })}
                    className="input-field min-h-[180px] py-3 leading-relaxed"
                    placeholder="Write your observations, notes, reminders..."
                  />
                </div>

                {/* Category + Color */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Category</label>
                    <select
                      value={form.category}
                      onChange={e => setForm({ ...form, category: e.target.value })}
                      className="input-field"
                    >
                      {CATEGORIES.filter(c => c.value !== 'ALL').map(c => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Color</label>
                    <div className="flex items-center gap-2 mt-1.5">
                      {COLORS.map(c => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => setForm({ ...form, color: c.value })}
                          className={`w-8 h-8 rounded-lg border-2 transition-all ${c.bg} ${
                            form.color === c.value
                              ? `ring-2 ${c.ring} border-transparent scale-110`
                              : `${c.border} hover:scale-105`
                          }`}
                          title={c.label}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </form>

              <div className="p-4 border-t border-gray-100 flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" onClick={handleSubmit} disabled={submitting} className="btn-primary">
                  {submitting ? 'Saving...' : editingNote ? 'Save Changes' : 'Create Note'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION */}
      <AnimatePresence>
        {deleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center"
            >
              <div className="w-12 h-12 mx-auto bg-red-50 rounded-xl flex items-center justify-center mb-3">
                <Trash2 className="w-6 h-6 text-red-500" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Delete Note</h3>
              <p className="text-sm text-gray-500 mb-5">This note will be removed. Are you sure?</p>
              <div className="flex gap-3 justify-center">
                <button onClick={() => setDeleteConfirm(null)} className="btn-secondary">Cancel</button>
                <button
                  onClick={() => deleteNote(deleteConfirm)}
                  className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ─── Note Card Component ──────────────────────────────────────────── */

interface NoteCardProps {
  note: Note
  expanded: boolean
  onToggleExpand: () => void
  onPin: () => void
  onEdit: () => void
  onDelete: () => void
}

function NoteCard({ note, expanded, onToggleExpand, onPin, onEdit, onDelete }: NoteCardProps) {
  const color = getColorClasses(note.color)
  const badge = CATEGORY_BADGE[note.category] || CATEGORY_BADGE.GENERAL

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className={`group rounded-2xl border ${color.bg} ${color.border} shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden`}
    >
      {/* Card header */}
      <div className="p-5 pb-0">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${badge.bg} ${badge.text}`}>
                {note.category}
              </span>
              {note.pinned && <Pin className="w-3 h-3 text-green-600" />}
            </div>
            <h3
              className="font-semibold text-gray-900 cursor-pointer hover:text-green-700 transition-colors"
              onClick={onToggleExpand}
            >
              {note.title}
            </h3>
          </div>

          {/* Actions (visible on hover) */}
          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={onPin}
              className="p-1.5 rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 transition-colors"
              title={note.pinned ? 'Unpin' : 'Pin'}
            >
              {note.pinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
            </button>
            <button
              onClick={onEdit}
              className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
              title="Edit"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              onClick={onDelete}
              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Content preview / expanded */}
      <div className="px-5 pt-2 pb-4">
        {note.content ? (
          <p
            className={`text-sm text-gray-600 leading-relaxed whitespace-pre-wrap cursor-pointer ${
              !expanded ? 'line-clamp-3' : ''
            }`}
            onClick={onToggleExpand}
          >
            {note.content}
          </p>
        ) : (
          <p className="text-sm text-gray-400 italic">No content</p>
        )}
      </div>

      {/* Footer */}
      <div className={`px-5 py-3 ${color.accent} flex items-center justify-between`}>
        <span className="text-[11px] text-gray-500">
          {formatRelativeDate(note.updatedAt)}
        </span>
        <span className="text-[11px] text-gray-400">
          by {note.author.name}
        </span>
      </div>
    </motion.div>
  )
}
