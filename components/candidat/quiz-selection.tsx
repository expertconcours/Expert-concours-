'use client'

import { useState, useEffect } from 'react'
import { collection, getDocs, query, where, orderBy, doc, getDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { useApp } from '@/contexts/app-context'
import { CustomCard, CustomButton, CustomSelect, Badge } from '@/components/ui-custom'
import { toast } from 'sonner'
import type { QuizResult } from '@/lib/types'

interface QuizSelectionProps {
  onStartQuiz: (mode: 'quiz' | 'revision' | 'examen_blanc') => void
}

export function QuizSelection({ onStartQuiz }: QuizSelectionProps) {
  const { currentUser, setCurrentUser, selectedConcours, setSelectedConcours } = useApp()
  const [concoursList, setConcoursList] = useState<string[]>([])
  const [history, setHistory] = useState<QuizResult[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadConcours()
    if (currentUser) {
      loadHistory(currentUser.pseudo)
    }
  }, [currentUser])

  const loadConcours = async () => {
    try {
      const snap = await getDocs(collection(db, 'concours'))
      const list: string[] = []
      snap.forEach((doc) => list.push(doc.id))
      setConcoursList(list)
    } catch (e) {
      console.error('Error loading concours:', e)
    }
  }

  const loadHistory = async (pseudo: string) => {
    try {
      const q = query(
        collection(db, 'resultats'),
        where('pseudo', '==', pseudo),
        orderBy('date', 'desc')
      )
      const snap = await getDocs(q).catch(() => 
        getDocs(query(collection(db, 'resultats'), where('pseudo', '==', pseudo)))
      )
      const results: QuizResult[] = []
      snap.forEach((d) => {
        const data = d.data()
        results.push({
          pseudo: data.pseudo,
          concours: data.concours,
          score: data.score,
          total: data.total,
          pct: data.total > 0 ? Math.round(data.score / data.total * 100) : 0,
          mode: data.mode || 'quiz',
          date: data.date?.toDate?.() || new Date(data.date)
        })
      })
      setHistory(results)
    } catch (e) {
      console.error('Error loading history:', e)
    }
  }

  const handleStartQuiz = async (mode: 'quiz' | 'revision' | 'examen_blanc') => {
    if (!selectedConcours) {
      toast.error('Choisissez un concours')
      return
    }

    if ((mode === 'revision' || mode === 'examen_blanc') && (!currentUser || !currentUser.premium)) {
      toast.warning('Cette fonctionnalite est reservee aux membres Premium')
      return
    }

    setLoading(true)
    try {
      // Check if concours has access code
      const concSnap = await getDoc(doc(db, 'concours', selectedConcours))
      if (concSnap.exists() && concSnap.data().codeAcces) {
        const codeReq = concSnap.data().codeAcces
        const saisi = prompt('🔑 Ce concours est protege.\nEntrez le code d\'acces :')
        if (!saisi || saisi.trim().toUpperCase() !== codeReq.toUpperCase()) {
          toast.error('Code d\'acces incorrect')
          setLoading(false)
          return
        }
      }
      onStartQuiz(mode)
    } catch (e) {
      console.error('Error starting quiz:', e)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    setCurrentUser(null)
    toast.success('Deconnexion reussie')
  }

  const modeIcon: Record<string, string> = { quiz: '📝', revision: '📖', examen_blanc: '🏫' }
  const modeLabel: Record<string, string> = { quiz: 'Quiz', revision: 'Revision', examen_blanc: 'Examen Blanc' }

  const avgPct = history.length > 0 
    ? Math.round(history.reduce((sum, h) => sum + h.pct, 0) / history.length) 
    : 0

  const getScoreColor = (pct: number) => {
    if (pct >= 70) return 'var(--success)'
    if (pct >= 50) return 'var(--gold)'
    return 'var(--danger)'
  }

  return (
    <>
      <div className="flex items-center justify-between mb-3.5">
        <div>
          <div className="text-[12px] text-[var(--muted)]">Connecte en tant que</div>
          <div className="font-bold text-[15px] text-[var(--gold-light)] flex items-center gap-2">
            {currentUser?.pseudo}
            {currentUser?.premium && <Badge variant="premium">⭐ Premium</Badge>}
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="bg-transparent border border-[var(--border)] text-[var(--muted)] py-1.5 px-3 rounded-lg text-[12px] cursor-pointer hover:border-[var(--accent-light)] hover:text-[var(--accent-light)] transition-all"
        >
          Deconnexion
        </button>
      </div>

      <CustomCard title="Choisir un concours" icon="📋">
        <CustomSelect
          value={selectedConcours}
          onChange={(e) => setSelectedConcours(e.target.value)}
          options={[
            { value: '', label: '— Choisir un concours —' },
            ...concoursList.map(c => ({ value: c, label: c }))
          ]}
        />
        <CustomButton variant="primary" onClick={() => handleStartQuiz('quiz')} loading={loading}>
          🏁 Lancer le quiz officiel →
        </CustomButton>
        <CustomButton variant="outline" onClick={() => handleStartQuiz('revision')} className="mt-1">
          📖 Mode revision libre ⭐ Premium
        </CustomButton>
        <CustomButton variant="gold" onClick={() => handleStartQuiz('examen_blanc')} className="mt-1">
          🏫 Examen Blanc complet ⭐ Premium
        </CustomButton>
      </CustomCard>

      {history.length > 0 && (
        <CustomCard title="Mon historique" icon="📊">
          <div className="flex gap-2.5 mb-3.5">
            <div className="flex-1 text-center p-3 bg-[var(--surface2)] rounded-[10px] border border-[var(--border)]">
              <div className="font-serif text-[22px] font-bold text-[var(--accent-light)]">
                {history.length}
              </div>
              <div className="text-[11px] text-[var(--muted)] mt-0.5">Sessions</div>
            </div>
            <div className="flex-1 text-center p-3 bg-[var(--surface2)] rounded-[10px] border border-[var(--border)]">
              <div 
                className="font-serif text-[22px] font-bold"
                style={{ color: getScoreColor(avgPct) }}
              >
                {avgPct}%
              </div>
              <div className="text-[11px] text-[var(--muted)] mt-0.5">Moy. generale</div>
            </div>
          </div>
          
          <div className="max-h-[300px] overflow-y-auto">
            {history.slice(0, 10).map((h, i) => (
              <div 
                key={i}
                className="flex items-center justify-between py-2.5 border-b border-[var(--border)] last:border-b-0"
              >
                <div>
                  <div className="text-[13px] font-semibold">{h.concours}</div>
                  <div className="text-[11px] text-[var(--muted)]">
                    {modeIcon[h.mode] || '📝'} {modeLabel[h.mode] || 'Quiz'} · {h.date.toLocaleDateString('fr-FR')}
                  </div>
                </div>
                <div className="text-right">
                  <div 
                    className="font-serif text-[18px] font-bold"
                    style={{ color: getScoreColor(h.pct) }}
                  >
                    {h.pct}%
                  </div>
                  <div className="text-[11px] text-[var(--muted)]">{h.score}/{h.total} pts</div>
                </div>
              </div>
            ))}
          </div>
        </CustomCard>
      )}
    </>
  )
}
