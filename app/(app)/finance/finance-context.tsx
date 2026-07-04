'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { toast } from 'sonner'

interface FinancialRecord {
  id: string
  date: string
  category: string
  description: string
  amount: number
  createdAt: string
}

interface FinanceContextType {
  expenses: FinancialRecord[]
  incomes: FinancialRecord[]
  metrics: { totalEggs: number; costPerEgg: number }
  loading: boolean
  fetchData: () => Promise<void>
  exportToCSV: () => void
  exportToExcel: () => Promise<void>
  addTransaction: (action: 'income' | 'expense', data: any) => Promise<void>
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined)

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [expenses, setExpenses] = useState<any[]>([])
  const [incomes, setIncomes] = useState<any[]>([])
  const [metrics, setMetrics] = useState({ totalEggs: 0, costPerEgg: 0 })
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/finance')
      const data = await res.json()
      if (res.ok) {
        setExpenses(data.expenses)
        setIncomes(data.incomes)
        setMetrics(data.metrics)
      } else {
        toast.error(data.error || 'Failed to load finance data')
      }
    } catch {
      toast.error('Connection error')
    } finally {
      setLoading(false)
    }
  }

  const exportToCSV = () => {
    const combined = [
      ...incomes.map((i) => ({ type: 'Income', ...i })),
      ...expenses.map((e) => ({ type: 'Expense', ...e })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    if (combined.length === 0) {
      toast.error('No data to export')
      return
    }

    const headers = ['Type', 'Date', 'Category', 'Description', 'Amount']
    const rows = combined.map((r) => [
      r.type,
      new Date(r.date).toLocaleDateString(),
      r.category,
      r.description.replace(/,/g, ' '),
      r.amount,
    ])

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `financial_report_${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const exportToExcel = async () => {
    try {
      const ExcelJS = await import('exceljs')
      const { saveAs } = await import('file-saver')
      const workbook = new ExcelJS.Workbook()
      const sheet = workbook.addWorksheet('Profit and Loss')
      
      const COGS_CATEGORIES = ['Feed', 'Medicine', 'Medicine & Health', 'Equipment']
      
      const incomeGrouped: Record<string, number> = {}
      incomes.forEach(i => {
        incomeGrouped[i.category] = (incomeGrouped[i.category] || 0) + i.amount
      })
      
      const cogsGrouped: Record<string, number> = {}
      const opExGrouped: Record<string, number> = {}
      expenses.forEach(e => {
        if (COGS_CATEGORIES.includes(e.category)) {
          cogsGrouped[e.category] = (cogsGrouped[e.category] || 0) + e.amount
        } else {
          opExGrouped[e.category] = (opExGrouped[e.category] || 0) + e.amount
        }
      })
      
      sheet.columns = [
        { header: '', key: 'colA', width: 5 },
        { header: '', key: 'account', width: 45 },
        { header: '', key: 'total', width: 20 }
      ]
      
      sheet.mergeCells('A1:C1')
      const titleCell = sheet.getCell('A1')
      titleCell.value = 'Poultry Farm ERP'
      titleCell.font = { bold: true, size: 14, color: { argb: 'FF2CA01C' } }
      titleCell.alignment = { horizontal: 'center' }
      
      sheet.mergeCells('A2:C2')
      const subtitleCell = sheet.getCell('A2')
      subtitleCell.value = 'Profit and Loss'
      subtitleCell.font = { bold: true, size: 12 }
      subtitleCell.alignment = { horizontal: 'center' }
      
      sheet.mergeCells('A3:C3')
      const dateCell = sheet.getCell('A3')
      dateCell.value = 'All Dates'
      dateCell.font = { size: 10, italic: true }
      dateCell.alignment = { horizontal: 'center' }
      
      sheet.addRow([]) // Row 4
      
      const headerRow = sheet.addRow(['', 'Account', 'Total'])
      headerRow.font = { bold: true }
      headerRow.getCell('total').alignment = { horizontal: 'right' }
      headerRow.getCell('account').border = { bottom: { style: 'thin' } }
      headerRow.getCell('total').border = { bottom: { style: 'thin' } }
      
      let currentRow = 6
      
      const addSection = (title: string, data: Record<string, number>) => {
        const titleRow = sheet.addRow(['', title, ''])
        titleRow.font = { bold: true }
        currentRow++
        
        let startRow = currentRow
        const entries = Object.entries(data)
        
        if (entries.length === 0) {
           sheet.addRow(['', '  No transactions', 0])
           currentRow++
        } else {
          entries.forEach(([cat, amt]) => {
            const r = sheet.addRow(['', '  ' + cat, amt])
            r.getCell('total').numFmt = '"$"#,##0.00'
            currentRow++
          })
        }
        
        const endRow = currentRow - 1
        const totalRow = sheet.addRow(['', `Total ${title}`, { formula: `SUM(C${startRow}:C${endRow})` }])
        totalRow.font = { bold: true }
        totalRow.getCell('total').numFmt = '"$"#,##0.00'
        totalRow.getCell('total').border = { top: { style: 'thin' } }
        currentRow++
        return totalRow
      }
      
      sheet.addRow([]) // spacing
      currentRow++
      const totalIncomeRow = addSection('Income', incomeGrouped)
      
      sheet.addRow([])
      currentRow++
      const totalCogsRow = addSection('Cost of Goods Sold', cogsGrouped)
      
      sheet.addRow([])
      currentRow++
      const gpRow = sheet.addRow(['', 'Gross Profit', { formula: `C${totalIncomeRow.number}-C${totalCogsRow.number}` }])
      gpRow.font = { bold: true }
      gpRow.getCell('total').numFmt = '"$"#,##0.00'
      gpRow.getCell('total').border = { top: { style: 'thin' }, bottom: { style: 'thin' } }
      currentRow++
      
      sheet.addRow([])
      currentRow++
      const totalOpExRow = addSection('Expenses', opExGrouped)
      
      sheet.addRow([])
      currentRow++
      const niRow = sheet.addRow(['', 'Net Income', { formula: `C${gpRow.number}-C${totalOpExRow.number}` }])
      niRow.font = { bold: true, size: 12 }
      niRow.getCell('total').numFmt = '"$"#,##0.00'
      niRow.getCell('total').border = { top: { style: 'thin' }, bottom: { style: 'double' } }
      
      const buffer = await workbook.xlsx.writeBuffer()
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      saveAs(blob, `Profit_and_Loss_${new Date().toISOString().split('T')[0]}.xlsx`)
      toast.success('Professional Excel report downloaded successfully')
    } catch (error) {
      console.error(error)
      toast.error('Failed to generate Excel file')
    }
  }

  const addTransaction = async (action: 'income' | 'expense', transactionData: any) => {
    const res = await fetch('/api/finance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action,
        ...transactionData,
      }),
    })

    const data = await res.json()
    if (res.ok) {
      toast.success(`${action === 'income' ? 'Income' : 'Expense'} logged successfully`)
      await fetchData()
    } else {
      toast.error(data.error || 'Failed to save log')
      throw new Error(data.error || 'Failed to save log')
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  return (
    <FinanceContext.Provider value={{ expenses, incomes, metrics, loading, fetchData, exportToCSV, exportToExcel, addTransaction }}>
      {children}
    </FinanceContext.Provider>
  )
}

export function useFinance() {
  const context = useContext(FinanceContext)
  if (!context) {
    throw new Error('useFinance must be used within a FinanceProvider')
  }
  return context
}
