'use client'

import { useState, useEffect, useCallback } from 'react'
import { collection, getDocs, doc, updateDoc, deleteDoc, setDoc, query, where } from 'firebase/firestore'
import { db, sha256 } from '@/lib/firebase'
import { CustomCard, CustomButton, CustomInput, Badge } from '@/components/ui-custom'
import { toast } from 'sonner'

interface Compte {
  id: string
  nom?: string
  actif: boolean
  demande?: boolean
}

export function AdminAccounts() {
  const [comptes, setComptes] = useState<Compte[]>([])
  const [demandes, setDemandes] = useState<Compte[]>([])
  const [newPseudo, setNewPseudo] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'' | 'actif' | 'inactif'>('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(false)

  const loadComptes = useCallback(async () => {
    try {
      const snap = await getDocs(collection(db, 'comptes'))
      const all: Compte[] = []
      snap.forEach((doc) => {
        all.push({ id: doc.id, ...doc.data() } as Compte)
      })
      all.sort((a, b) => a.id.localeCompare(b.id))
      setComptes(all)
    } catch (e) {
      console.error('Error loading comptes:', e)
    }
  }, [])

  const loadDemandes = useCallback(async () => {
    try {
      const q = query(
        collection(db, 'comptes'),
        where('demande', '==', true),
        where('actif', '==', false)
      )
      const snap = await getDocs(q)
      const items: Compte[] = []
      snap.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as Compte)
      })
      setDemandes(items)
    } catch (e) {
      console.error('Error loading demandes:', e)
    }
  }, [])

  useEffect(() => {
    loadComptes()
    loadDemandes()
  }, [loadComptes, loadDemandes])

  const createCompte = async () => {
    if (!newPseudo || !newPassword) {
      toast.error('Remplissez pseudo et mot de passe')
      return
    }
    setLoading(true)
    try {
      const snap = await getDocs(query(collection(db, 'comptes'), where('__name__', '==', newPseudo)))
      if (!snap.empty) {
        toast.warning('Ce pseudo existe deja')
        return
      }
      const passwordHash = await sha256(newPassword)
      await setDoc(doc(db, 'comptes', newPseudo), {
        password: passwordHash,
        actif: false,
        createdAt: new Date()
      })
      setNewPseudo('')
      setNewPassword('')
      toast.success('Compte cree (inactif). Activez-le ci-dessous.')
      await loadComptes()
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    } finally {
      setLoading(false)
    }
  }

  const toggleCompte = async (pseudo: string, actif: boolean) => {
    try {
      await updateDoc(doc(db, 'comptes', pseudo), { actif })
      toast.success(actif ? `${pseudo} active` : `${pseudo} desactive`)
      await loadComptes()
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    }
  }

  const deleteCompte = async (pseudo: string) => {
    if (!confirm(`Supprimer le compte de ${pseudo} ?`)) return
    try {
      await deleteDoc(doc(db, 'comptes', pseudo))
      toast.success('Compte supprime')
      await loadComptes()
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    }
  }

  const approuverDemande = async (pseudo: string) => {
    try {
      await updateDoc(doc(db, 'comptes', pseudo), { actif: true, demande: false })
      toast.success(`${pseudo} approuve !`)
      await loadDemandes()
      await loadComptes()
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    }
  }

  const refuserDemande = async (pseudo: string) => {
    if (!confirm(`Refuser et supprimer la demande de ${pseudo} ?`)) return
    try {
      await deleteDoc(doc(db, 'comptes', pseudo))
      toast.success('Demande refusee')
      await loadDemandes()
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    }
  }

  const toggleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelected(new Set(filteredComptes.map(c => c.id)))
    } else {
      setSelected(new Set())
    }
  }

  const toggleSelect = (id: string) => {
    const newSet = new Set(selected)
    if (newSet.has(id)) {
      newSet.delete(id)
    } else {
      newSet.add(id)
    }
    setSelected(newSet)
  }

  const bulkAction = async (action: 'activer' | 'desactiver' | 'supprimer') => {
    if (selected.size === 0) {
      toast.warning('Aucun candidat selectionne')
      return
    }
    const msg = action === 'activer' 
      ? `Activer ${selected.size} compte(s) ?`
      : action === 'desactiver'
        ? `Desactiver ${selected.size} compte(s) ?`
        : `Supprimer definitivement ${selected.size} compte(s) ?`
    
    if (!confirm(msg)) return

    try {
      for (const pseudo of selected) {
        if (action === 'supprimer') {
          await deleteDoc(doc(db, 'comptes', pseudo))
        } else {
          await updateDoc(doc(db, 'comptes', pseudo), { actif: action === 'activer' })
        }
      }
      toast.success(`${selected.size} compte(s) ${action === 'activer' ? 'active(s)' : action === 'desactiver' ? 'desactive(s)' : 'supprime(s)'}`)
      setSelected(new Set())
      await loadComptes()
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    }
  }

  const filteredComptes = comptes.filter((c) => {
    const matchSearch = c.id.toLowerCase().includes(search.toLowerCase()) || 
      (c.nom || '').toLowerCase().includes(search.toLowerCase())
    const matchFilter = filter === '' ? true : filter === 'actif' ? c.actif : !c.actif
    return matchSearch && matchFilter
  })

  return (
    <>
      {/* Demandes */}
      <CustomCard title="Demandes d'inscription" icon="🔔">
        <p className="text-[var(--muted)] text-[13px] mb-3.5">
          Candidats en attente d&apos;approbation.
        </p>
        {demandes.length === 0 ? (
          <div className="text-center text-[var(--muted)] py-3 text-[13px]">
            Aucune demande en attente
          </div>
        ) : (
          <div className="space-y-2">
            {demandes.map((d) => (
              <div 
                key={d.id}
                className="flex items-center justify-between p-3 bg-[var(--surface2)] border border-[var(--border)] rounded-[10px]"
              >
                <div>
                  <div className="font-semibold text-[14px]">{d.nom || d.id}</div>
                  <div className="text-[11px] text-[var(--muted)]">Pseudo : <strong>{d.id}</strong></div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => approuverDemande(d.id)}
                    className="py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-[rgba(62,207,142,.2)] text-[var(--success)] cursor-pointer border-none"
                  >
                    Approuver
                  </button>
                  <button
                    onClick={() => refuserDemande(d.id)}
                    className="py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-[rgba(255,90,90,.2)] text-[var(--danger)] cursor-pointer border-none"
                  >
                    Refuser
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CustomCard>

      {/* Gestion comptes */}
      <CustomCard title="Gestion des comptes candidats" icon="👥">
        <p className="text-[var(--muted)] text-[13px] mb-3.5">
          Seuls les comptes <strong className="text-[var(--success)]">actifs</strong> peuvent se connecter.
        </p>
        
        <CustomInput
          placeholder="Pseudo du candidat"
          value={newPseudo}
          onChange={(e) => setNewPseudo(e.target.value)}
        />
        <CustomInput
          type="password"
          placeholder="Mot de passe"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        <CustomButton variant="primary" onClick={createCompte} loading={loading}>
          Creer le compte
        </CustomButton>

        <div className="flex gap-2 mt-2.5 mb-2.5">
          <input
            placeholder="🔍 Rechercher un candidat..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-[var(--surface2)] border border-[var(--border)] rounded-[10px] py-2.5 px-3 text-[var(--text)] text-[14px] outline-none"
          />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
            className="bg-[var(--surface2)] border border-[var(--border)] rounded-[10px] py-2.5 px-3 text-[var(--text)] text-[12px] outline-none"
          >
            <option value="">Tous</option>
            <option value="actif">Actifs</option>
            <option value="inactif">Inactifs</option>
          </select>
        </div>

        {/* Bulk actions */}
        <div className="flex items-center gap-2 p-2.5 bg-[var(--surface2)] rounded-[10px] border border-[var(--border)] flex-wrap mb-2">
          <label className="flex items-center gap-1.5 text-[12px] cursor-pointer">
            <input
              type="checkbox"
              checked={selected.size === filteredComptes.length && filteredComptes.length > 0}
              onChange={(e) => toggleSelectAll(e.target.checked)}
              className="w-4 h-4 cursor-pointer"
            />
            Tout selectionner
          </label>
          <div className="flex-1" />
          <button
            onClick={() => bulkAction('activer')}
            className="py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-[rgba(62,207,142,.2)] text-[var(--success)] cursor-pointer border-none"
          >
            Activer
          </button>
          <button
            onClick={() => bulkAction('desactiver')}
            className="py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-[rgba(255,90,90,.2)] text-[var(--danger)] cursor-pointer border-none"
          >
            Desactiver
          </button>
          <button
            onClick={() => bulkAction('supprimer')}
            className="py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-[rgba(255,90,90,.15)] text-[var(--danger)] cursor-pointer border-none"
          >
            Supprimer
          </button>
        </div>

        <div className="space-y-2 max-h-[400px] overflow-y-auto">
          {filteredComptes.length === 0 ? (
            <div className="text-center text-[var(--muted)] py-3 text-[13px]">
              Aucun resultat
            </div>
          ) : (
            filteredComptes.map((c) => (
              <div 
                key={c.id}
                className="flex items-center gap-2.5 p-3 bg-[var(--surface2)] border border-[var(--border)] rounded-[10px]"
              >
                <input
                  type="checkbox"
                  checked={selected.has(c.id)}
                  onChange={() => toggleSelect(c.id)}
                  className="w-4 h-4 cursor-pointer"
                />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-[14px] truncate">
                    {c.nom || c.id} <span className="text-[11px] text-[var(--muted)]">({c.id})</span>
                  </div>
                  <div className="text-[11px] text-[var(--muted)] mt-0.5">
                    <Badge variant={c.actif ? 'actif' : 'inactif'}>
                      {c.actif ? 'Actif' : 'Inactif'}
                    </Badge>
                  </div>
                </div>
                <div className="flex gap-1.5 flex-shrink-0">
                  {c.actif ? (
                    <button
                      onClick={() => toggleCompte(c.id, false)}
                      className="py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-[rgba(255,90,90,.2)] text-[var(--danger)] cursor-pointer border-none"
                    >
                      Desactiver
                    </button>
                  ) : (
                    <button
                      onClick={() => toggleCompte(c.id, true)}
                      className="py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-[rgba(62,207,142,.2)] text-[var(--success)] cursor-pointer border-none"
                    >
                      Activer
                    </button>
                  )}
                  <button
                    onClick={() => deleteCompte(c.id)}
                    className="py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-[rgba(255,90,90,.15)] text-[var(--danger)] cursor-pointer border-none"
                  >
                    🗑
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        
        <div className="text-[11px] text-[var(--muted)] text-center mt-2">
          {filteredComptes.length} candidat(s)
        </div>
      </CustomCard>
    </>
  )
}
