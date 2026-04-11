'use client'

import { useApp } from '@/contexts/app-context'
import { CustomButton } from '@/components/ui-custom'
import { AdminLogin } from './admin-login'
import { AdminDashboard } from './admin-dashboard'
import { AdminAccounts } from './admin-accounts'
import { AdminConcours } from './admin-concours'
import { AdminPremium } from './admin-premium'
import { toast } from 'sonner'

export function AdminPanel() {
  const { isAdminLoggedIn, setIsAdminLoggedIn } = useApp()

  if (!isAdminLoggedIn) {
    return <AdminLogin />
  }

  const handleLogout = () => {
    setIsAdminLoggedIn(false)
    toast.success('Deconnexion admin')
  }

  return (
    <>
      <div className="flex justify-end mb-3">
        <button
          onClick={handleLogout}
          className="bg-transparent border border-[var(--border)] text-[var(--muted)] py-1.5 px-3 rounded-lg text-[12px] cursor-pointer hover:border-[var(--danger)] hover:text-[var(--danger)] transition-all"
        >
          🔒 Deconnexion Admin
        </button>
      </div>
      
      <AdminDashboard />
      <AdminAccounts />
      <AdminConcours />
      <AdminPremium />
    </>
  )
}
