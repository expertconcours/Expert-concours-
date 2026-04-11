'use client'

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'
import type { User } from '@/lib/types'

type Tab = 'candidat' | 'ressources' | 'premium' | 'admin'

interface AppContextType {
  currentUser: User | null
  setCurrentUser: (user: User | null) => void
  activeTab: Tab
  setActiveTab: (tab: Tab) => void
  isAdminLoggedIn: boolean
  setIsAdminLoggedIn: (value: boolean) => void
  selectedConcours: string
  setSelectedConcours: (concours: string) => void
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [activeTab, setActiveTab] = useState<Tab>('candidat')
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false)
  const [selectedConcours, setSelectedConcours] = useState('')

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        activeTab,
        setActiveTab,
        isAdminLoggedIn,
        setIsAdminLoggedIn,
        selectedConcours,
        setSelectedConcours,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider')
  }
  return context
}
