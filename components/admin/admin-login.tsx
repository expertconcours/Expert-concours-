'use client'

import { useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { useApp } from '@/contexts/app-context'
import { CustomCard, CustomButton, CustomInput } from '@/components/ui-custom'
import { toast } from 'sonner'

const DEFAULT_ADMIN_CODE = 'admin2025'

export function AdminLogin() {
  const { setIsAdminLoggedIn } = useApp()
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async () => {
    if (!code) {
      toast.error('Entrez le code admin')
      return
    }

    setLoading(true)
    try {
      let validCode = DEFAULT_ADMIN_CODE
      try {
        const snap = await getDoc(doc(db, 'config', 'adminCode'))
        if (snap.exists() && snap.data().code) {
          validCode = snap.data().code
        }
      } catch (e) {
        // Use default code
      }

      if (code !== validCode) {
        toast.error('Code incorrect')
        setCode('')
        return
      }

      setIsAdminLoggedIn(true)
      toast.success('Acces admin accorde')
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <CustomCard title="Acces Administrateur" icon="🔑">
      <p className="text-[var(--muted)] text-[13px] mb-3.5">
        Espace reserve a l&apos;equipe Expert Concours.
      </p>
      <CustomInput
        type="password"
        placeholder="Code secret admin"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
      />
      <CustomButton variant="primary" onClick={handleLogin} loading={loading}>
        Acceder au panneau
      </CustomButton>
    </CustomCard>
  )
}
