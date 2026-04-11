'use client'

import { useEffect, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { AppProvider, useApp } from '@/contexts/app-context'
import { Header } from '@/components/header'
import { Tabs } from '@/components/tabs'
import { CandidatPanel } from '@/components/candidat/candidat-panel'
import { RessourcesPanel } from '@/components/ressources/ressources-panel'
import { PremiumPanel } from '@/components/premium/premium-panel'
import { AdminPanel } from '@/components/admin/admin-panel'
import type { ConfigMessage } from '@/lib/types'

function MessageBanner() {
  const [message, setMessage] = useState<ConfigMessage | null>(null)

  useEffect(() => {
    const loadMessage = async () => {
      try {
        const snap = await getDoc(doc(db, 'config', 'message'))
        if (snap.exists() && snap.data().actif) {
          setMessage(snap.data() as ConfigMessage)
        }
      } catch (e) {
        // Silently fail
      }
    }
    loadMessage()
  }, [])

  if (!message) return null

  return (
    <div className="bg-gradient-to-r from-[rgba(212,169,51,.15)] to-[rgba(46,125,82,.1)] border border-[rgba(212,169,51,.3)] rounded-[var(--radius)] py-3.5 px-4 mb-4 text-[13px] leading-relaxed">
      <strong>{message.titre}</strong><br />
      <span>{message.texte}</span>
    </div>
  )
}

function AppContent() {
  const { activeTab } = useApp()

  return (
    <div className="relative z-10 max-w-[480px] mx-auto px-4 pb-20 pt-5">
      <Header />
      <MessageBanner />
      <Tabs />
      
      <div className="animate-fade-up">
        {activeTab === 'candidat' && <CandidatPanel />}
        {activeTab === 'ressources' && <RessourcesPanel />}
        {activeTab === 'premium' && <PremiumPanel />}
        {activeTab === 'admin' && <AdminPanel />}
      </div>
    </div>
  )
}

export default function Home() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  )
}
