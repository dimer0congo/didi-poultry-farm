'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  ShoppingCart,
  DollarSign,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  CheckCircle,
  Clock,
  Printer,
  X,
  Bird,
  Egg,
  TrendingUp,
} from 'lucide-react'
import { toast } from 'sonner'
import { formatDate, formatCurrency } from '@/lib/utils'

interface SaleItem {
  id: string
  description: string
  quantity: number
  unitPrice: number
  amount: number
}

interface SaleOrder {
  id: string
  type: 'EGGS' | 'BIRDS'
  date: string
  customerName: string
  status: 'PENDING' | 'PAID' | 'CANCELLED'
  totalAmount: number
  paidAmount: number
  notes: string | null
  createdAt: string
  saleItems: SaleItem[]
}

interface Flock {
  id: string
  name: string
  currentQuantity: number
}

export default function SalesPage() {
  const [orders, setOrders] = useState<SaleOrder[]>([])
  const [flocks, setFlocks] = useState<Flock[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  // Modals
  const [showOrderModal, setShowOrderModal] = useState(false)
  const [invoiceOrder, setInvoiceOrder] = useState<SaleOrder | null>(null)

  // Form State
  const [formType, setFormType] = useState<'EGGS' | 'BIRDS'>('EGGS')
  const [formFlockId, setFormFlockId] = useState('')
  const [formCustomer, setFormCustomer] = useState('')
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0])
  const [formStatus, setFormStatus] = useState<'PENDING' | 'PAID'>('PAID')
  const [formPaidAmount, setFormPaidAmount] = useState('')
  const [formNotes, setFormNotes] = useState('')

  // Line items
  const [items, setItems] = useState<Array<{ description: string; quantity: string; unitPrice: string }>>([
    { description: 'Fresh Eggs (Trays)', quantity: '10', unitPrice: '4.50' },
  ])

  const [submitting, setSubmitting] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/sales')
      const data = await res.json()
      if (res.ok) {
        setOrders(data)
      } else {
        toast.error(data.error || 'Failed to load sales')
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
        setFlocks(data.filter((f: any) => f.currentQuantity > 0 && f.deletedAt === null))
      }
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    fetchData()
    fetchFlocks()
  }, [])

  // Auto-set item description when type changes
  useEffect(() => {
    if (formType === 'EGGS') {
      setItems([{ description: 'Fresh Eggs (Trays)', quantity: '10', unitPrice: '4.50' }])
    } else {
      setItems([{ description: 'Live Broiler Birds', quantity: '50', unitPrice: '6.00' }])
      if (flocks.length > 0 && !formFlockId) {
        setFormFlockId(flocks[0].id)
      }
    }
  }, [formType, flocks])

  // Helper: calculate form totals
  const formTotalAmount = items.reduce((sum, item) => {
    const q = parseFloat(item.quantity || '0')
    const p = parseFloat(item.unitPrice || '0')
    return sum + q * p
  }, 0)

  // Auto-set paid amount if PAID status is selected
  useEffect(() => {
    if (formStatus === 'PAID') {
      setFormPaidAmount(formTotalAmount.toFixed(2))
    } else {
      setFormPaidAmount('0.00')
    }
  }, [formStatus, formTotalAmount])

  const handleAddItemRow = () => {
    setItems([...items, { description: '', quantity: '1', unitPrice: '0.00' }])
  }

  const handleRemoveItemRow = (idx: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== idx))
    }
  }

  const handleItemChange = (idx: number, field: string, value: string) => {
    const updated = [...items]
    updated[idx] = { ...updated[idx], [field]: value }
    setItems(updated)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (items.some((i) => !i.description || !i.quantity || !i.unitPrice)) {
      toast.error('All items must have description, quantity, and price')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: formType,
          date: formDate,
          customerName: formCustomer,
          status: formStatus,
          paidAmount: formPaidAmount,
          notes: formNotes,
          saleItems: items,
          flockId: formType === 'BIRDS' ? formFlockId : undefined,
        }),
      })

      const data = await res.json()
      if (res.ok) {
        toast.success('Sale Order created successfully')
        setShowOrderModal(false)
        setFormCustomer('')
        setFormNotes('')
        fetchData()
        fetchFlocks()
      } else {
        toast.error(data.error || 'Failed to create sale order')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSubmitting(false)
    }
  }

  // Filter orders
  const filteredOrders = orders.filter((o) =>
    o.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    o.id.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // Calculations
  const totalRev = orders.reduce((sum, o) => sum + o.totalAmount, 0)
  const totalPaid = orders.reduce((sum, o) => sum + o.paidAmount, 0)
  const totalDue = totalRev - totalPaid

  return (
    <div className="space-y-6">
      {/* Top action row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">Record sales of eggs and live birds, track invoices and payments.</p>
        </div>
        <button onClick={() => setShowOrderModal(true)} className="btn-primary flex items-center gap-1.5 self-start sm:self-auto">
          <Plus className="w-4 h-4" />
          New Sale Order
        </button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalRev)}</p>
              <p className="text-xs text-gray-500">Total Billed Revenue</p>
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalPaid)}</p>
              <p className="text-xs text-gray-500">Payments Collected</p>
            </div>
          </div>
        </div>

        <div className={`kpi-card ${totalDue > 0 ? 'bg-amber-50/50 border-amber-200' : ''}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalDue)}</p>
              <p className="text-xs text-gray-500">Outstanding Receivables</p>
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center">
              <ShoppingCart className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{orders.length}</p>
              <p className="text-xs text-gray-500">Total Invoiced Orders</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter / Search Row */}
      <div className="section-card p-4 flex items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by customer or invoice #..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field pl-9 py-1.5 text-xs"
          />
        </div>
        <button
          onClick={fetchData}
          className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Sale Order List */}
      <div className="section-card overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-500">
            <Loader2 className="w-8 h-8 animate-spin text-green-600 mb-2" />
            <span>Loading sale invoices...</span>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <ShoppingCart className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-base font-medium">No sales recorded</p>
            <p className="text-xs text-gray-400 mt-1">Create a new sale order for eggs or live birds.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="py-4 px-6">Invoice #</th>
                  <th className="py-4 px-6">Date</th>
                  <th className="py-4 px-6">Customer</th>
                  <th className="py-4 px-6">Category</th>
                  <th className="py-4 px-6">Total Amount</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3.5 px-6 font-mono text-xs font-semibold text-gray-950">
                      INV-{order.id.slice(-6).toUpperCase()}
                    </td>
                    <td className="py-3.5 px-6">{formatDate(order.date)}</td>
                    <td className="py-3.5 px-6 font-medium">{order.customerName}</td>
                    <td className="py-3.5 px-6">
                      <span className="flex items-center gap-1">
                        {order.type === 'EGGS' ? (
                          <Egg className="w-3.5 h-3.5 text-amber-500" />
                        ) : (
                          <Bird className="w-3.5 h-3.5 text-green-500" />
                        )}
                        {order.type === 'EGGS' ? 'Egg Sale' : 'Bird Sale'}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 font-semibold">{formatCurrency(order.totalAmount)}</td>
                    <td className="py-3.5 px-6">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          order.status === 'PAID'
                            ? 'bg-green-100 text-green-700 border border-green-200'
                            : 'bg-amber-100 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        onClick={() => setInvoiceOrder(order)}
                        className="text-xs text-blue-700 hover:text-blue-800 font-semibold bg-blue-50 hover:bg-blue-100/70 border border-blue-200 py-1 px-3 rounded-lg flex items-center gap-1.5 ml-auto"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal - Create Sale Order */}
      <AnimatePresence>
        {showOrderModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-2xl w-full overflow-hidden border border-gray-100 flex flex-col max-h-[90vh]"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-stone-50">
                <h3 className="font-bold text-gray-900 flex items-center gap-2 text-base">
                  <ShoppingCart className="w-5 h-5 text-green-600" />
                  New Sale Order / Invoice
                </h3>
                <button
                  onClick={() => setShowOrderModal(false)}
                  className="text-gray-400 hover:text-gray-600 text-xl font-medium"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Sale Type</label>
                    <select
                      value={formType}
                      onChange={(e) => setFormType(e.target.value as any)}
                      className="input-field"
                      required
                    >
                      <option value="EGGS">Egg Sale</option>
                      <option value="BIRDS">Live Birds Sale</option>
                    </select>
                  </div>

                  {formType === 'BIRDS' && (
                    <div>
                      <label className="label">Select Source Flock</label>
                      <select
                        value={formFlockId}
                        onChange={(e) => setFormFlockId(e.target.value)}
                        className="input-field"
                        required
                      >
                        {flocks.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name} ({f.currentQuantity} birds available)
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Customer Name</label>
                    <input
                      type="text"
                      value={formCustomer}
                      onChange={(e) => setFormCustomer(e.target.value)}
                      placeholder="e.g. Gourmet Foods Inc."
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Invoice Date</label>
                    <input
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      className="input-field"
                      required
                    />
                  </div>
                </div>

                {/* Line Items Section */}
                <div className="space-y-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">Invoice Line Items</h4>
                    <button
                      type="button"
                      onClick={handleAddItemRow}
                      className="text-xs text-green-600 hover:text-green-700 font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Item
                    </button>
                  </div>

                  <div className="space-y-2">
                    {items.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                          placeholder="Item description"
                          className="input-field flex-1 py-1.5 text-xs"
                          required
                        />
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                          placeholder="Qty"
                          className="input-field w-20 py-1.5 text-xs text-center"
                          min="0.01"
                          step="any"
                          required
                        />
                        <input
                          type="number"
                          value={item.unitPrice}
                          onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                          placeholder="Price"
                          className="input-field w-24 py-1.5 text-xs text-center"
                          min="0"
                          step="any"
                          required
                        />
                        <div className="text-xs font-semibold text-gray-700 w-16 text-right pr-1">
                          ${(parseFloat(item.quantity || '0') * parseFloat(item.unitPrice || '0')).toFixed(2)}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveItemRow(idx)}
                          className="p-1 text-gray-400 hover:text-red-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Subtotals & Payments */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-gray-100">
                  <div>
                    <label className="label">Order Status</label>
                    <select
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as any)}
                      className="input-field"
                    >
                      <option value="PAID">PAID</option>
                      <option value="PENDING">PENDING</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Amount Paid ($)</label>
                    <input
                      type="number"
                      step="any"
                      value={formPaidAmount}
                      onChange={(e) => setFormPaidAmount(e.target.value)}
                      placeholder="0.00"
                      className="input-field"
                      required
                    />
                  </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-4 flex justify-between items-center mt-2">
                  <span className="text-sm font-semibold text-gray-700">Total Invoice Amount:</span>
                  <span className="text-xl font-black text-gray-950">${formTotalAmount.toFixed(2)}</span>
                </div>

                <div>
                  <label className="label">Customer Notes</label>
                  <input
                    type="text"
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    placeholder="e.g. Delivery terms, packaging instructions"
                    className="input-field"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowOrderModal(false)}
                    className="px-4 py-2 border border-gray-200 text-gray-700 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="btn-primary py-2 px-5">
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Issue Invoice'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Invoice Viewer Popup */}
      <AnimatePresence>
        {invoiceOrder && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-gray-200 flex flex-col p-8 font-sans"
            >
              {/* Top controls */}
              <div className="flex justify-end gap-2 mb-6 border-b border-gray-100 pb-3 no-print">
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-lg flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Invoice
                </button>
                <button
                  onClick={() => setInvoiceOrder(null)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Printable Area */}
              <div className="space-y-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">Poultry Farming ERP</h2>
                    <p className="text-xs text-gray-500">Smart Livestock Management SaaS</p>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-black text-gray-900 font-mono">
                      INV-{invoiceOrder.id.slice(-6).toUpperCase()}
                    </div>
                    <p className="text-xs text-gray-500">Date: {formatDate(invoiceOrder.date)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 py-4 border-y border-gray-100 text-sm">
                  <div>
                    <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Bill To:</p>
                    <p className="font-bold text-gray-800 mt-1">{invoiceOrder.customerName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Order Details:</p>
                    <p className="mt-1">
                      Sale Type:{' '}
                      <span className="font-semibold">{invoiceOrder.type === 'EGGS' ? 'Eggs' : 'Live Birds'}</span>
                    </p>
                    <p>
                      Status:{' '}
                      <span
                        className={`font-bold ${invoiceOrder.status === 'PAID' ? 'text-green-600' : 'text-amber-600'}`}
                      >
                        {invoiceOrder.status}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Items Table */}
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-xs font-bold text-gray-400 uppercase">
                      <th className="py-2">Description</th>
                      <th className="py-2 text-center">Quantity</th>
                      <th className="py-2 text-right">Unit Price</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {invoiceOrder.saleItems?.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 font-medium">{item.description}</td>
                        <td className="py-3 text-center">{item.quantity}</td>
                        <td className="py-3 text-right">{formatCurrency(item.unitPrice)}</td>
                        <td className="py-3 text-right font-semibold">{formatCurrency(item.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Totals */}
                <div className="border-t border-gray-200 pt-4 flex flex-col items-end text-sm space-y-1.5">
                  <div className="flex justify-between w-64">
                    <span className="text-gray-500">Subtotal:</span>
                    <span className="font-medium text-gray-900">{formatCurrency(invoiceOrder.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between w-64 border-t border-gray-100 pt-1.5">
                    <span className="text-gray-500">Amount Paid:</span>
                    <span className="font-medium text-gray-900">{formatCurrency(invoiceOrder.paidAmount)}</span>
                  </div>
                  <div className="flex justify-between w-64 text-base font-bold border-t border-gray-200 pt-2 text-gray-900">
                    <span>Due Balance:</span>
                    <span>{formatCurrency(invoiceOrder.totalAmount - invoiceOrder.paidAmount)}</span>
                  </div>
                </div>

                {invoiceOrder.notes && (
                  <div className="bg-stone-50 rounded-xl p-4 text-xs text-stone-600">
                    <p className="font-semibold mb-1">Customer Terms / Notes:</p>
                    <p>{invoiceOrder.notes}</p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
