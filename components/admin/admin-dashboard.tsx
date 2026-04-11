'use client'

import { useState, useEffect } from 'react'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { CustomCard, CustomButton, StatItem } from '@/components/ui-custom'

interface DashboardStats {
  actifs: number
  premium: number
  demandes: number
  sessionsMois: number
  dernieres: Array<{
    pseudo: string
    concours: string
    pct: number
    date: Date
  }>
}

export function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadDashboard()
  }, [])

  const loadDashboard = async () => {
    setLoading(true)
    try {
      const [comptesSnap, premiumSnap, demandesSnap, resultatsSnap] = await Promise.all([
        getDocs(query(collection(db, 'comptes'), where('actif', '==', true))),
        getDocs(query(collection(db, 'premium'), where('actif', '==', true))),
        getDocs(query(collection(db, 'comptes'), where('demande', '==', true), where('actif', '==', false))),
        getDocs(collection(db, 'resultats'))
      ])

      const now = new Date()
      let sessionsMois = 0
      const dernieres: DashboardStats['dernieres'] = []

      resultatsSnap.forEach((doc) => {
        const d = doc.data()
        const date = d.date?.toDate?.() || (d.date ? new Date(d.date) : null)
        if (date && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()) {
          sessionsMois++
        }
        dernieres.push({
          pseudo: d.pseudo,
          concours: d.concours,
          pct: d.pct || 0,
          date: date || new Date()
        })
      })

      dernieres.sort((a, b) => b.date.getTime() - a.date.getTime())

      setStats({
        actifs: comptesSnap.size,
        premium: premiumSnap.size,
        demandes: demandesSnap.size,
        sessionsMois,
        dernieres: dernieres.slice(0, 5)
      })
    } catch (e) {
      console.error('Error loading dashboard:', e)
    } finally {
      setLoading(false)
    }
  }

  const getScoreColor = (pct: number) => {
    if (pct >= 70) return 'var(--success)'
    if (pct >= 50) return 'var(--gold)'
    return 'var(--danger)'
  }

  return (
    <CustomCard title="Tableau de bord" icon="📋">
      {stats && (
        <>
          <div className="grid grid-cols-2 gap-2.5 mb-3.5">
            <StatItem value={stats.actifs} label="Candidats actifs" color="var(--success)" />
            <StatItem value={stats.premium} label="Membres Premium" color="var(--gold)" />
            <StatItem 
              value={stats.demandes} 
              label="Demandes en attente" 
              color={stats.demandes > 0 ? 'var(--warn)' : 'var(--muted)'} 
            />
            <StatItem value={stats.sessionsMois} label="Sessions ce mois" color="var(--accent-light)" />
          </div>

          {stats.dernieres.length > 0 && (
            <div className="text-[12px] text-[var(--muted)]">
              <div className="text-[11px] font-bold text-[var(--gold)] tracking-wide uppercase mb-2">
                5 dernieres sessions
              </div>
              {stats.dernieres.map((r, i) => (
                <div 
                  key={i}
                  className="flex justify-between items-center py-1.5 border-b border-[var(--border)] last:border-b-0"
                >
                  <div>
                    <span className="font-semibold">{r.pseudo}</span>{' '}
                    <span className="text-[var(--muted)]">{r.concours}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold" style={{ color: getScoreColor(r.pct) }}>{r.pct}%</span>{' '}
                    <span className="text-[10px] text-[var(--muted)]">
                      {r.date.toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <CustomButton 
        variant="outline" 
        onClick={loadDashboard} 
        loading={loading}
        className="mt-2 text-[12px] py-2.5"
      >
        🔄 Actualiser
      </CustomButton>
    </CustomCard>
  )
}
