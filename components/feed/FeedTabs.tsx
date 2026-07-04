'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Wheat, BookOpen, Package, Sliders, TrendingUp } from 'lucide-react'

const tabs = [
  { name: 'Overview', href: '/feed', icon: Wheat },
  { name: 'Consumption Logs', href: '/feed/logs', icon: BookOpen },
  { name: 'Inventory', href: '/feed/inventory', icon: Package },
  { name: 'Feed Types', href: '/feed/types', icon: Sliders },
]

export default function FeedTabs() {
  const pathname = usePathname()

  return (
    <div className="flex gap-1 border-b border-gray-200">
      {tabs.map((tab) => {
        const isActive = pathname === tab.href
        return (
          <Link
            key={tab.name}
            href={tab.href}
            className={`
              relative flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-lg transition-all
              ${isActive
                ? 'text-green-700 bg-green-50/60 border-b-2 border-green-500'
                : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50 border-b-2 border-transparent'
              }
            `}
          >
            <tab.icon className={`w-4 h-4 ${isActive ? 'text-green-600' : 'text-gray-400'}`} />
            {tab.name}
          </Link>
        )
      })}
    </div>
  )
}
