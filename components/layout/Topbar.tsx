'use client'

import { usePathname } from 'next/navigation'
import { Bell, Search, Check } from 'lucide-react'
import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/tasks': 'Tasks',
  '/flocks': 'Flock Management',
  '/eggs': 'Egg Production',
  '/feed': 'Feed Management',
  '/health': 'Health & Veterinary',
  '/inventory': 'Inventory',
  '/sales': 'Sales',
  '/finance': 'Finance',
  '/reports': 'Reports',
  '/settings': 'Settings',
}

export default function Topbar() {
  const pathname = usePathname()
  const [userName, setUserName] = useState('')
  const [notifications, setNotifications] = useState<any[]>([])
  const [showNotifications, setShowNotifications] = useState(false)
  const notifRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const name = document.cookie
      .split('; ')
      .find((row) => row.startsWith('user-name='))
      ?.split('=')?.[1]
    setUserName(name ? decodeURIComponent(name) : 'User')

    fetchNotifications()
  }, [])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications')
      if (res.ok) {
        const data = await res.json()
        setNotifications(data)
      }
    } catch (e) {
      console.error(e)
    }
  }

  const markAllAsRead = async () => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true })
      })
      if (res.ok) fetchNotifications()
    } catch (e) {
      console.error(e)
    }
  }

  const toggleNotifications = () => {
    setShowNotifications(!showNotifications)
    if (!showNotifications) markAllAsRead()
  }

  const segments = pathname.split('/').filter(Boolean)
  const title = pageTitles['/' + segments[0]] || segments[0] || 'Dashboard'

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 sticky top-0 z-20">
      {/* Breadcrumb */}
      <div>
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-0.5">
          <span>Home</span>
          {segments.map((seg, i) => (
            <span key={i} className="flex items-center gap-2">
              <span>/</span>
              <span className={i === segments.length - 1 ? 'text-gray-900 font-medium' : ''}>
                {seg.charAt(0).toUpperCase() + seg.slice(1)}
              </span>
            </span>
          ))}
        </div>
        <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-4">
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search..."
            className="input-field pl-9 w-56 bg-gray-50 border-gray-200"
          />
        </div>

        <div className="relative" ref={notifRef}>
          <button 
            onClick={toggleNotifications}
            className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <Bell className="w-5 h-5 text-gray-500" />
            {notifications.some(n => !n.read) && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500"></span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
              <div className="p-3 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <h3 className="font-semibold text-gray-900">Notifications</h3>
                <button onClick={markAllAsRead} className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1">
                  <Check className="w-3 h-3" /> Mark all read
                </button>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-sm text-gray-500">No notifications</div>
                ) : (
                  notifications.map(n => (
                    <Link 
                      key={n.id} 
                      href={n.link || '#'} 
                      onClick={() => setShowNotifications(false)}
                      className={`block p-4 border-b border-gray-50 hover:bg-gray-50 transition-colors ${!n.read ? 'bg-blue-50/30' : ''}`}
                    >
                      <p className="text-sm text-gray-800">{n.message}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                      </p>
                    </Link>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
          <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center">
            <span className="text-white text-sm font-semibold">
              {userName.charAt(0).toUpperCase() || 'U'}
            </span>
          </div>
          <span className="text-sm font-medium text-gray-700 hidden md:block">{userName}</span>
        </div>
      </div>
    </header>
  )
}
