'use client'

import { useState, useEffect, useCallback } from 'react'
import { collection, getDocs, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { CustomCard, CustomButton, CustomInput, CustomSelect, Badge } from '@/components/ui-custom'
import { toast } from 'sonner'

interface PremiumUser {
  id: string
  actif: boolean
  expiration?: Date
}

export function AdminPremium() {
  const [premiumUsers, setPremiumUsers] = useState<PremiumUser[]>([])
  const [comptes, setComptes] = useState<string[]>([])
  const [selectedCompte, setSelectedCompte] = useState('')
  const [duree, setDuree] = useState('30')

  const loadPremium = useCallback(async () => {
    try {
      const snap = await getDocs(collection(db, 'premium'))
      const items: PremiumUser[] = []
      snap.forEach((doc) => {
        const d = doc.data()
        items.push({
          id: doc.id,
          actif: d.actif || false,
          expiration: d.expiration?.toDate?.() || (d.expiration ? new Date(d.expiration) : undefined)
        })
      })
      setPremiumUsers(items)
    } catch (e) {
      console.error('Error loading premium:', e)
    }
  }, [])

  const loadComptes = useCallback(async () => {
    try {
      const snap = await getDocs(collection(db, 'comptes'))
      const list: string[] = []
      snap.forEach((doc) => list.push(doc.id))
      setComptes(list)
    } catch (e) {
      console.error('Error loading comptes:', e)
    }
  }, [])

  useEffect(() => {
    loadPremium()
    loadComptes()
  }, [loadPremium, loadComptes])

  const activerPremium = async () => {
    if (!selectedCompte) {
      toast.error('Selectionnez un compte')
      return
    }
    try {
      const expiration = new Date()
      expiration.setDate(expiration.getDate() + parseInt(duree))
      await setDoc(doc(db, 'premium', selectedCompte), {
        actif: true,
        expiration,
        activatedAt: new Date()
      })
      toast.success(`Premium active pour ${selectedCompte} (${duree} jours)`)
      setSelectedCompte('')
      await loadPremium()
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    }
  }

  const togglePremium = async (pseudo: string, actif: boolean) => {
    try {
      await updateDoc(doc(db, 'premium', pseudo), { actif })
      toast.success(actif ? `Premium active pour ${pseudo}` : `Premium desactive pour ${pseudo}`)
      await loadPremium()
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    }
  }

  const deletePremium = async (pseudo: string) => {
    if (!confirm(`Supprimer l'acces premium de ${pseudo} ?`)) return
    try {
      await deleteDoc(doc(db, 'premium', pseudo))
      toast.success('Acces premium supprime')
      await loadPremium()
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    }
  }

  const isExpired = (exp?: Date) => {
    if (!exp) return false
    return new Date() > exp
  }

  return (
    <CustomCard title="Gestion Premium" icon="⭐">
      <p className="text-[var(--muted)] text-[13px] mb-3.5">
        Activez ou desactivez l&apos;acces Premium pour les candidats.
      </p>

      <CustomSelect
        label="Compte candidat"
        value={selectedCompte}
        onChange={(e) => setSelectedCompte(e.target.value)}
        options={[
          { value: '', label: '— Selectionner un compte —' },
          ...comptes.map(c => ({ value: c, label: c }))
        ]}
      />
      <CustomSelect
        label="Duree"
        value={duree}
        onChange={(e) => setDuree(e.target.value)}
        options={[
          { value: '7', label: '7 jours' },
          { value: '30', label: '30 jours' },
          { value: '90', label: '90 jours' },
          { value: '180', label: '6 mois' },
          { value: '365', label: '1 an' }
        ]}
      />
      <CustomButton variant="gold" onClick={activerPremium}>
        ⭐ Activer Premium
      </CustomButton>

      <div className="h-px bg-[var(--border)] my-3.5" />

      <div className="text-[13px] font-bold text-[var(--gold)] uppercase tracking-wide mb-2.5">
        Membres Premium ({premiumUsers.length})
      </div>

      {premiumUsers.length === 0 ? (
        <div className="text-center text-[var(--muted)] py-3 text-[13px]">
          Aucun membre Premium
        </div>
      ) : (
        <div className="space-y-2 max-h-[300px] overflow-y-auto">
          {premiumUsers.map((p) => {
            const expired = isExpired(p.expiration)
            return (
              <div 
                key={p.id}
                className="flex items-center justify-between p-3 bg-[var(--surface2)] border border-[var(--border)] rounded-[10px]"
              >
                <div>
                  <div className="font-semibold text-[14px] flex items-center gap-2">
                    {p.id}
                    <Badge variant={p.actif && !expired ? 'premium' : 'inactif'}>
                      {p.actif && !expired ? '⭐ Actif' : expired ? '⏰ Expire' : 'Inactif'}
                    </Badge>
                  </div>
                  {p.expiration && (
                    <div className="text-[11px] text-[var(--muted)] mt-0.5">
                      Expire le {p.expiration.toLocaleDateString('fr-FR')}
                    </div>
                  )}
                </div>
                <div className="flex gap-1.5">
                  {p.actif ? (
                    <button
                      onClick={() => togglePremium(p.id, false)}
                      className="py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-[rgba(255,90,90,.2)] text-[var(--danger)] cursor-pointer border-none"
                    >
                      Desactiver
                    </button>
                  ) : (
                    <button
                      onClick={() => togglePremium(p.id, true)}
                      className="py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-[rgba(62,207,142,.2)] text-[var(--success)] cursor-pointer border-none"
                    >
                      Reactiver
                    </button>
                  )}
                  <button
                    onClick={() => deletePremium(p.id)}
                    className="py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-[rgba(255,90,90,.15)] text-[var(--danger)] cursor-pointer border-none"
                  >
                    🗑
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </CustomCard>
  )
}
