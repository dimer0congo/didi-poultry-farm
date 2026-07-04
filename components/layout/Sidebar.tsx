'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard,
  Bird,
  Egg,
  Wheat,
  HeartPulse,
  Package,
  ShoppingCart,
  DollarSign,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  ListTodo,
  StickyNote,
} from 'lucide-react'

const navItems = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Tasks', href: '/tasks', icon: ListTodo },
  { label: 'Notes', href: '/notes', icon: StickyNote },
  { label: 'Flocks', href: '/flocks', icon: Bird },
  { label: 'Egg Production', href: '/eggs', icon: Egg },
  { label: 'Feed', href: '/feed', icon: Wheat },
  { label: 'Health', href: '/health', icon: HeartPulse },
  { label: 'Inventory', href: '/inventory', icon: Package },
  { label: 'Sales', href: '/sales', icon: ShoppingCart },
  { label: 'Finance', href: '/finance', icon: DollarSign },
  { label: 'Reports', href: '/reports', icon: BarChart3 },
  { label: 'Settings', href: '/settings', icon: Settings },
]

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const [userRole, setUserRole] = useState('WORKER') // default to lowest privilege before load
  const pathname = usePathname()

  useEffect(() => {
    const role = document.cookie
      .split('; ')
      .find((row) => row.startsWith('user-role='))
      ?.split('=')?.[1]
    setUserRole(role ? decodeURIComponent(role) : 'WORKER')
  }, [])

  const filteredNavItems = navItems.filter(item => {
    if (userRole === 'OWNER' || userRole === 'MANAGER') return true
    if (userRole === 'ACCOUNTANT') {
      return ['Dashboard', 'Tasks', 'Notes', 'Inventory', 'Sales', 'Finance', 'Reports'].includes(item.label)
    }
    // WORKER
    return ['Dashboard', 'Tasks', 'Notes', 'Flocks', 'Egg Production', 'Feed', 'Health', 'Inventory'].includes(item.label)
  })

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    window.location.href = '/login'
  }

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 260 }}
      transition={{ duration: 0.2, ease: 'easeInOut' }}
      className="sidebar h-screen flex flex-col sticky top-0 z-30 overflow-hidden"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 h-16 border-b border-white/10">
        <div className="w-8 h-8 rounded-lg bg-green-500 flex items-center justify-center flex-shrink-0">
          <Bird className="w-5 h-5 text-white" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="text-base font-bold text-white whitespace-nowrap"
            >
              PoultryERP
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {filteredNavItems.map((item) => {
          const isActive = pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group ${
                isActive
                  ? 'bg-green-500/20 text-green-400'
                  : 'text-emerald-100/70 hover:bg-white/5 hover:text-white'
              }`}
            >
              <item.icon className={`w-5 h-5 flex-shrink-0 ${
                isActive ? 'text-green-400' : 'text-emerald-200/50 group-hover:text-white'
              }`} />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
          )
        })}
      </nav>

      {/* Bottom */}
      <div className="px-3 pb-4 space-y-1">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-emerald-100/70 hover:bg-red-500/10 hover:text-red-400 transition-all w-full"
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="whitespace-nowrap"
              >
                Logout
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center justify-center w-full py-2 rounded-lg text-emerald-200/50 hover:text-white hover:bg-white/5 transition-all"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </motion.aside>
  )
}
