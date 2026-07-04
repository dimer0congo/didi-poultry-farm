'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useState, useRef, useEffect } from 'react'
import {
  Grid,
  ArrowDownLeft,
  ArrowUpRight,
  HeartPulse,
  PieChart,
  Briefcase,
  Download,
  Plus,
  ChevronDown
} from 'lucide-react'

import { FinanceProvider } from './finance-context'

export default function FinanceLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const tabs = [
    { id: '/finance', label: 'Overview', icon: Grid },
    { id: '/finance/quickbooks', label: 'Reports', icon: Briefcase },
    { id: '/finance/income', label: 'Income', icon: ArrowDownLeft },
    { id: '/finance/expense', label: 'Expense', icon: ArrowUpRight },
    { id: '/finance/health', label: 'Health', icon: HeartPulse },
    { id: '/finance/analytics', label: ' Analytics', icon: PieChart },
  ]

  const currentTab = tabs.find(t => t.id === pathname) || tabs[0]

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const exportToCSV = () => {
    // Placeholder - would need data from context or children
    console.log('Exporting CSV...')
  }

  return (
    <FinanceProvider>
      <div className="space-y-4 max-w-7xl mx-auto">
        {/* Top Banner Row - Clean & Minimalistic */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 py-4 border-b border-gray-100">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            {/* Navigation Dropdown */}
            <div className="relative mt-2 sm:mt-0 sm:ml-4 sm:pl-4 sm:border-l sm:border-gray-200" ref={dropdownRef}>
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="flex items-center gap-2 px-4 py-2 bg-white text-gray-700 text-sm font-semibold rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors shadow-xs"
              >
                {currentTab && <currentTab.icon className="w-4 h-4 text-emerald-600" />}
                {currentTab?.label || 'Navigate'}
                <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {isDropdownOpen && (
                <div className="absolute top-full left-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50">
                  {tabs.map((tab) => {
                    const Icon = tab.icon
                    const isActive = pathname === tab.id
                    return (
                      <Link
                        key={tab.id}
                        href={tab.id}
                        onClick={() => setIsDropdownOpen(false)}
                        className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors ${isActive
                          ? 'bg-emerald-50 text-emerald-700 font-semibold'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                          }`}
                      >
                        <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-600' : 'text-gray-400'}`} />
                        {tab.label}
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-2 md:mt-0">
            <button
              onClick={exportToCSV}
              className="px-4 py-2 bg-white text-gray-700 text-sm font-medium rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors shadow-xs flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
            <Link
              href="/finance/log-expense"
              className="px-4 py-2 bg-white text-gray-700 text-sm font-medium rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors shadow-xs flex items-center gap-2"
            >
              Expense
            </Link>
            <Link
              href="/finance/log-income"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg transition-colors shadow-xs flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Income
            </Link>
          </div>
        </div>

        {children}
      </div>
    </FinanceProvider>
  )
}
