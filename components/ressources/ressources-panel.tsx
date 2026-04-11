'use client'

import { useState, useEffect } from 'react'
import { collection, getDocs, orderBy, query } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { useApp } from '@/contexts/app-context'
import { CustomCard, Badge } from '@/components/ui-custom'
import type { Resource } from '@/lib/types'

export function RessourcesPanel() {
  const { currentUser } = useApp()
  const [resources, setResources] = useState<Resource[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadResources()
  }, [])

  const loadResources = async () => {
    try {
      const q = query(collection(db, 'accompagnement'), orderBy('date', 'desc'))
      const snap = await getDocs(q)
      const items: Resource[] = []
      snap.forEach((doc) => {
        const d = doc.data()
        items.push({
          id: doc.id,
          titre: d.titre || 'Sans titre',
          type: d.type,
          url: d.url,
          contenu: d.contenu,
          premiumOnly: d.premiumOnly || false,
          date: d.date?.toDate?.() || new Date(d.date)
        })
      })
      setResources(items)
    } catch (e) {
      console.error('Error loading resources:', e)
    } finally {
      setLoading(false)
    }
  }

  return (
    <CustomCard title="Ressources & Fiches de revision" icon="📚">
      <p className="text-[var(--muted)] text-[13px] mb-3.5">
        Documents et exercices mis a disposition par l&apos;equipe pedagogique.
      </p>
      
      {loading ? (
        <div className="text-center text-[var(--muted)] py-6">Chargement...</div>
      ) : resources.length === 0 ? (
        <div className="text-center text-[var(--muted)] py-6">Aucune ressource disponible</div>
      ) : (
        <div className="space-y-2.5">
          {resources.map((r) => {
            const isPremiumOnly = r.premiumOnly && (!currentUser || !currentUser.premium)
            
            return (
              <div 
                key={r.id}
                className="p-3.5 bg-[var(--surface2)] border border-[var(--border)] rounded-[10px]"
              >
                <div className="flex items-center gap-2 font-semibold text-[14px] mb-1.5">
                  {r.titre}
                  {r.premiumOnly && <Badge variant="premium">⭐ Premium</Badge>}
                </div>
                
                {isPremiumOnly ? (
                  <div className="text-[12px] text-[var(--muted)]">
                    ⭐ Reserve aux membres Premium
                  </div>
                ) : r.type === 'pdf' ? (
                  <a 
                    href={r.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-[13px] text-[var(--accent-light)] no-underline hover:underline"
                  >
                    📄 Telecharger le PDF
                  </a>
                ) : r.type === 'video' ? (
                  <a 
                    href={r.contenu} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-[13px] text-[var(--accent-light)] no-underline hover:underline"
                  >
                    🎥 Voir la video
                  </a>
                ) : (
                  <div className="text-[13px] text-[var(--muted)] leading-relaxed mt-1">
                    {r.contenu}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </CustomCard>
  )
}
