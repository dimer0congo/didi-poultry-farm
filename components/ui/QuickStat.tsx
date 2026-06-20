'use client'

import { type LucideIcon } from 'lucide-react'
import { motion } from 'framer-motion'

interface QuickStatProps {
  label: string
  value: string
  icon: LucideIcon
  iconBg: string
  iconColor: string
  delta?: { value: string; positive: boolean } | null
  index?: number
}

export default function QuickStat({
  label,
  value,
  icon: Icon,
  iconBg,
  iconColor,
  delta,
  index = 0,
}: QuickStatProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="kpi-card"
    >
      <div className="flex items-center justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center`}>
          <Icon className={`w-5 h-5 ${iconColor}`} />
        </div>
        {delta && (
          <span
            className={`text-xs font-semibold flex items-center gap-0.5 ${
              delta.positive ? 'text-green-600' : 'text-red-500'
            }`}
          >
            {delta.positive ? '▲' : '▼'} {delta.value}
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-sm text-gray-500 mt-1">{label}</p>
    </motion.div>
  )
}
