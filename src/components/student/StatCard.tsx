import React from 'react'
import { LucideIcon } from 'lucide-react'

interface StatCardProps {
  icon: LucideIcon
  iconBgColor: string
  iconColor: string
  label: string
  value: string | number
}

export const StatCard: React.FC<StatCardProps> = ({
  icon: Icon,
  iconBgColor,
  iconColor,
  label,
  value,
}) => {
  return (
    <div className="card">
      <div className="flex items-center space-x-3">
        <div className={`p-3 ${iconBgColor} rounded-lg`}>
          <Icon className={`w-6 h-6 ${iconColor}`} />
        </div>
        <div>
          <p className="text-sm text-gray-600">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  )
}
