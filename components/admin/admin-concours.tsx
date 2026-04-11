'use client'

import { useState, useEffect, useCallback } from 'react'
import { collection, getDocs, doc, setDoc, deleteDoc, addDoc, updateDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { CustomCard, CustomButton, CustomInput, CustomSelect } from '@/components/ui-custom'
import { toast } from 'sonner'

interface Question {
  id: string
  question: string
  options: string[]
  answer: number | number[]
  type: string
  explication: string
}

export function AdminConcours() {
  const [concoursList, setConcoursList] = useState<string[]>([])
  const [newConcours, setNewConcours] = useState('')
  const [selectedConcours, setSelectedConcours] = useState('')
  const [deleteSelected, setDeleteSelected] = useState('')
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(false)
  
  // Import state
  const [importMode, setImportMode] = useState<'csv' | 'json' | 'form'>('csv')
  const [csvInput, setCsvInput] = useState('')
  const [jsonInput, setJsonInput] = useState('')
  const [formData, setFormData] = useState({
    question: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    answer: '0',
    type: 'normal',
    explication: ''
  })

  const loadConcours = useCallback(async () => {
    try {
      const snap = await getDocs(collection(db, 'concours'))
      const list: string[] = []
      snap.forEach((doc) => list.push(doc.id))
      setConcoursList(list)
    } catch (e) {
      console.error('Error loading concours:', e)
    }
  }, [])

  useEffect(() => {
    loadConcours()
  }, [loadConcours])

  const createConcours = async () => {
    if (!newConcours) {
      toast.error('Entrez un nom')
      return
    }
    try {
      await setDoc(doc(db, 'concours', newConcours), { created: new Date() })
      setNewConcours('')
      toast.success('Concours cree !')
      await loadConcours()
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    }
  }

  const createTodayConcours = async () => {
    const today = new Date().toLocaleDateString('fr-FR').replace(/\//g, '-')
    try {
      await setDoc(doc(db, 'concours', `Concours_${today}`), { created: new Date() })
      toast.success('Concours du jour cree !')
      await loadConcours()
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    }
  }

  const deleteConcours = async () => {
    if (!deleteSelected) {
      toast.error('Choisissez un concours')
      return
    }
    if (!confirm(`Supprimer "${deleteSelected}" et TOUTES ses questions ?\nCette action est irreversible.`)) {
      return
    }
    try {
      // Delete all questions first
      const qcmSnap = await getDocs(collection(db, 'concours', deleteSelected, 'qcm'))
      for (const d of qcmSnap.docs) {
        await deleteDoc(d.ref)
      }
      await deleteDoc(doc(db, 'concours', deleteSelected))
      toast.success(`Concours "${deleteSelected}" supprime (${qcmSnap.size} questions)`)
      setDeleteSelected('')
      await loadConcours()
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    }
  }

  const loadQuestions = async (concours: string) => {
    if (!concours) {
      setQuestions([])
      return
    }
    try {
      const snap = await getDocs(collection(db, 'concours', concours, 'qcm'))
      const items: Question[] = []
      snap.forEach((doc) => {
        const d = doc.data()
        items.push({
          id: doc.id,
          question: d.question,
          options: d.options || [],
          answer: d.answer,
          type: d.type || 'normal',
          explication: d.explication || ''
        })
      })
      setQuestions(items)
    } catch (e) {
      console.error('Error loading questions:', e)
    }
  }

  const parseCSV = (raw: string) => {
    const lines = raw.split('\n').map(l => l.trim()).filter(l => l.length > 0)
    const result: Array<{
      question: string
      options: string[]
      answer: number | number[]
      type: string
      explication: string
    }> = []
    
    lines.forEach((line) => {
      const parts = line.split('|').map(p => p.trim())
      if (parts.length < 2) return
      
      const question = parts[0]
      const options = parts.slice(1, 5).filter(p => p.length > 0)
      if (!question || options.length < 2) return

      let answer: number | number[] = 0
      const rawAns = (parts[5] || 'A').trim().toUpperCase()
      if (rawAns.includes(',')) {
        answer = rawAns.split(',').map(x => {
          const c = x.trim()
          return isNaN(Number(c)) ? c.charCodeAt(0) - 65 : parseInt(c)
        })
      } else {
        answer = isNaN(Number(rawAns)) ? rawAns.charCodeAt(0) - 65 : parseInt(rawAns)
      }

      const type = (parts[6] || 'normal').trim().toLowerCase()
      const explication = (parts[7] || '').trim()

      result.push({
        question,
        options,
        answer,
        type: ['normal', 'expert'].includes(type) ? type : 'normal',
        explication
      })
    })

    return result
  }

  const importQuestions = async () => {
    if (!selectedConcours) {
      toast.error('Choisissez un concours cible')
      return
    }

    setLoading(true)
    try {
      let questionsToImport: Array<{
        question: string
        options: string[]
        answer: number | number[]
        type: string
        explication: string
      }> = []

      if (importMode === 'csv') {
        if (!csvInput.trim()) {
          toast.error('Aucun contenu a importer')
          return
        }
        questionsToImport = parseCSV(csvInput)
      } else if (importMode === 'json') {
        if (!jsonInput.trim()) {
          toast.error('Aucun contenu a importer')
          return
        }
        try {
          const data = JSON.parse(jsonInput)
          if (!Array.isArray(data)) throw new Error('Doit etre un tableau [ ]')
          questionsToImport = data
        } catch (e: unknown) {
          const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
          toast.error(`JSON invalide : ${errorMessage}`)
          return
        }
      } else if (importMode === 'form') {
        if (!formData.question || !formData.optA || !formData.optB) {
          toast.error('Remplissez au moins la question et 2 options')
          return
        }
        questionsToImport = [{
          question: formData.question,
          options: [formData.optA, formData.optB, formData.optC, formData.optD].filter(o => o),
          answer: parseInt(formData.answer),
          type: formData.type,
          explication: formData.explication
        }]
      }

      if (questionsToImport.length === 0) {
        toast.error('Aucune question valide trouvee')
        return
      }

      for (const q of questionsToImport) {
        await addDoc(collection(db, 'concours', selectedConcours, 'qcm'), q)
      }

      toast.success(`${questionsToImport.length} question(s) importee(s) !`)
      setCsvInput('')
      setJsonInput('')
      setFormData({
        question: '',
        optA: '',
        optB: '',
        optC: '',
        optD: '',
        answer: '0',
        type: 'normal',
        explication: ''
      })
      await loadQuestions(selectedConcours)
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    } finally {
      setLoading(false)
    }
  }

  const deleteQuestion = async (id: string) => {
    if (!confirm('Supprimer cette question ?')) return
    try {
      await deleteDoc(doc(db, 'concours', selectedConcours, 'qcm', id))
      toast.success('Question supprimee')
      await loadQuestions(selectedConcours)
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    }
  }

  const loadExampleCSV = () => {
    setCsvInput(`Qu'est-ce que le Burkina Faso etait appele avant 1984 ? | Haute-Volta | Cote d'Ivoire | Niger | Mali | A | normal | Le pays s'appelait Haute-Volta avant d'etre rebaptise Burkina Faso le 4 aout 1984.
Quelle institution forme les hauts fonctionnaires au Burkina Faso ? | ENAM | Universite de Ouagadougou | ENAREF | ENA France | A | expert | L'ENAM forme les cadres de l'administration publique.`)
    toast.success('Exemple charge')
  }

  const loadExampleJSON = () => {
    setJsonInput(JSON.stringify([
      { question: "Qu'est-ce que le Burkina Faso etait appele avant 1984 ?", options: ["Haute-Volta","Cote d'Ivoire","Niger","Mali"], answer: 0, type: "normal", explication: "Le pays s'appelait Haute-Volta." },
      { question: "Quelle institution forme les hauts fonctionnaires ?", options: ["ENAM","Universite de Ouaga","ENAREF","ENA France"], answer: 0, type: "expert", explication: "L'ENAM forme les cadres." }
    ], null, 2))
    toast.success('Exemple charge')
  }

  return (
    <>
      {/* Gestion concours */}
      <CustomCard title="Gestion des concours" icon="➕">
        <CustomInput
          placeholder="Nom du concours (ex: ENAM_2025)"
          value={newConcours}
          onChange={(e) => setNewConcours(e.target.value)}
        />
        <CustomButton variant="primary" onClick={createConcours}>
          Creer le concours
        </CustomButton>
        <CustomButton variant="outline" onClick={createTodayConcours}>
          📅 Concours du jour
        </CustomButton>

        <div className="h-px bg-[var(--border)] my-3.5" />

        <div className="text-[13px] font-bold text-[var(--gold)] uppercase tracking-wide mb-2.5">
          🗑 Supprimer un concours
        </div>
        <p className="text-[var(--muted)] text-[12px] mb-2.5 leading-relaxed">
          Supprime le concours ET toutes ses questions. Action irreversible.
        </p>
        <CustomSelect
          value={deleteSelected}
          onChange={(e) => setDeleteSelected(e.target.value)}
          options={[
            { value: '', label: '— Choisir un concours —' },
            ...concoursList.map(c => ({ value: c, label: c }))
          ]}
        />
        <CustomButton variant="danger" onClick={deleteConcours}>
          🗑 Supprimer ce concours
        </CustomButton>
      </CustomCard>

      {/* Import QCM */}
      <CustomCard title="Importer des questions en masse" icon="📥">
        <label className="block text-[12px] text-[var(--muted)] mb-1">Concours cible</label>
        <CustomSelect
          value={selectedConcours}
          onChange={(e) => {
            setSelectedConcours(e.target.value)
            loadQuestions(e.target.value)
          }}
          options={[
            { value: '', label: '— Choisir un concours —' },
            ...concoursList.map(c => ({ value: c, label: c }))
          ]}
        />

        {/* Mode tabs */}
        <div className="flex bg-[var(--surface2)] rounded-[10px] p-0.5 gap-0.5 mb-3.5 border border-[var(--border)]">
          {(['csv', 'json', 'form'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setImportMode(mode)}
              className={`flex-1 py-2 px-1 rounded-lg text-[12px] font-semibold cursor-pointer border-none transition-all ${
                importMode === mode 
                  ? 'bg-gradient-to-r from-[var(--accent)] to-[var(--accent-light)] text-white' 
                  : 'bg-transparent text-[var(--muted)]'
              }`}
            >
              {mode === 'csv' ? '📋 Format Tableau' : mode === 'json' ? '{ } JSON' : '✏️ Formulaire'}
            </button>
          ))}
        </div>

        {importMode === 'csv' && (
          <>
            <div className="bg-[rgba(46,125,82,.08)] border border-[rgba(46,125,82,.25)] rounded-[10px] p-3 mb-2.5 text-[12px] leading-relaxed text-[var(--muted)]">
              📌 <strong className="text-[var(--text)]">Format simple, une question par ligne :</strong><br />
              <code className="text-[var(--gold)] text-[11px]">Question | Option A | Option B | Option C | Option D | Bonne reponse (A/B/C/D) | Type (normal/expert) | Explication</code>
            </div>
            <div className="flex gap-2 mb-2">
              <CustomButton variant="outline" onClick={loadExampleCSV} className="flex-1 text-[12px] py-2.5 m-0">
                📄 Voir un exemple
              </CustomButton>
              <CustomButton variant="outline" onClick={() => setCsvInput('')} className="flex-1 text-[12px] py-2.5 m-0">
                🗑 Vider
              </CustomButton>
            </div>
            <textarea
              value={csvInput}
              onChange={(e) => setCsvInput(e.target.value)}
              placeholder="Question | Opt A | Opt B | Opt C | Opt D | A | normal | Explication"
              className="w-full min-h-[160px] bg-[var(--surface2)] border border-[var(--border)] rounded-[10px] p-3 text-[var(--text)] text-[13px] leading-relaxed outline-none resize-y"
            />
          </>
        )}

        {importMode === 'json' && (
          <>
            <div className="bg-[rgba(46,125,82,.08)] border border-[rgba(46,125,82,.25)] rounded-[10px] p-3 mb-2.5 text-[12px] leading-relaxed text-[var(--muted)]">
              📌 <strong className="text-[var(--text)]">Tableau JSON, une question par objet :</strong><br />
              <code className="text-[var(--gold)] text-[11px]">{`{"question":"...","options":["A","B","C","D"],"answer":0,"type":"normal","explication":"..."}`}</code>
            </div>
            <div className="flex gap-2 mb-2">
              <CustomButton variant="outline" onClick={loadExampleJSON} className="flex-1 text-[12px] py-2.5 m-0">
                📄 Voir un exemple
              </CustomButton>
              <CustomButton variant="outline" onClick={() => setJsonInput('')} className="flex-1 text-[12px] py-2.5 m-0">
                🗑 Vider
              </CustomButton>
            </div>
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder='[{"question":"...","options":["A","B","C","D"],"answer":0}]'
              className="w-full min-h-[160px] bg-[var(--surface2)] border border-[var(--border)] rounded-[10px] p-3 text-[var(--text)] text-[12px] outline-none resize-y font-mono"
            />
          </>
        )}

        {importMode === 'form' && (
          <>
            <div className="bg-[rgba(212,169,51,.08)] border border-[rgba(212,169,51,.2)] rounded-[10px] p-3 mb-3 text-[12px] text-[var(--muted)]">
              ✏️ Saisissez une question a la fois. Ideal pour ajouter 1 a 5 questions rapidement.
            </div>
            <CustomInput
              label="Question"
              placeholder="Entrez votre question..."
              value={formData.question}
              onChange={(e) => setFormData({ ...formData, question: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-2">
              <CustomInput
                placeholder="A. Option A"
                value={formData.optA}
                onChange={(e) => setFormData({ ...formData, optA: e.target.value })}
              />
              <CustomInput
                placeholder="B. Option B"
                value={formData.optB}
                onChange={(e) => setFormData({ ...formData, optB: e.target.value })}
              />
              <CustomInput
                placeholder="C. Option C (optionnel)"
                value={formData.optC}
                onChange={(e) => setFormData({ ...formData, optC: e.target.value })}
              />
              <CustomInput
                placeholder="D. Option D (optionnel)"
                value={formData.optD}
                onChange={(e) => setFormData({ ...formData, optD: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <CustomSelect
                label="Bonne reponse"
                value={formData.answer}
                onChange={(e) => setFormData({ ...formData, answer: e.target.value })}
                options={[
                  { value: '0', label: 'A' },
                  { value: '1', label: 'B' },
                  { value: '2', label: 'C' },
                  { value: '3', label: 'D' }
                ]}
              />
              <CustomSelect
                label="Type"
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                options={[
                  { value: 'normal', label: 'Normal' },
                  { value: 'expert', label: 'Expert' }
                ]}
              />
            </div>
            <CustomInput
              label="Explication (optionnel)"
              placeholder="Explication de la bonne reponse..."
              value={formData.explication}
              onChange={(e) => setFormData({ ...formData, explication: e.target.value })}
            />
          </>
        )}

        <CustomButton variant="gold" onClick={importQuestions} loading={loading} className="mt-3">
          📥 Importer les questions
        </CustomButton>
      </CustomCard>

      {/* Liste questions */}
      {selectedConcours && questions.length > 0 && (
        <CustomCard title={`Questions (${questions.length})`} icon="📋">
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {questions.map((q) => (
              <div 
                key={q.id}
                className="p-3 bg-[var(--surface2)] border border-[var(--border)] rounded-[10px]"
              >
                <div className="text-[13px] font-medium mb-2">{q.question}</div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => deleteQuestion(q.id)}
                    className="py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-[rgba(255,90,90,.15)] text-[var(--danger)] cursor-pointer border-none"
                  >
                    🗑 Supprimer
                  </button>
                </div>
              </div>
            ))}
          </div>
        </CustomCard>
      )}
    </>
  )
}
