'use client'

import { useApp } from '@/contexts/app-context'
import { cn } from '@/lib/utils'

const tabs = [
  { id: 'candidat', label: 'Candidat', icon: '👤' },
  { id: 'ressources', label: 'Ressources', icon: '📚' },
  { id: 'premium', label: 'Premium', icon: '⭐' },
  { id: 'admin', label: 'Admin', icon: '⚙️' },
] as const

export function Tabs() {
  const { activeTab, setActiveTab } = useApp()

  return (
    <div className="flex bg-[var(--surface)] rounded-xl p-1 mb-5 border border-[var(--border)] gap-0.5">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={cn(
            'flex-1 py-2.5 px-1 text-center text-[11px] font-semibold cursor-pointer rounded-lg transition-all leading-tight select-none',
            activeTab === tab.id
              ? 'bg-gradient-to-r from-[var(--accent)] to-[var(--accent-light)] text-white shadow-[0_4px_16px_rgba(46,125,82,.4)]'
              : 'text-[var(--muted)] hover:text-[var(--text)]'
          )}
        >
          {tab.icon} {tab.label}
        </button>
      ))}
    </div>
  )
}
