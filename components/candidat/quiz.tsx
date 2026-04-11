'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { collection, getDocs, addDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { useApp } from '@/contexts/app-context'
import { CustomCard, CustomButton } from '@/components/ui-custom'
import { toast } from 'sonner'
import type { Question } from '@/lib/types'
import { cn } from '@/lib/utils'

interface QuizProps {
  mode: 'quiz' | 'revision' | 'examen_blanc'
  onFinish: () => void
}

export function Quiz({ mode, onFinish }: QuizProps) {
  const { currentUser, selectedConcours } = useApp()
  const [questions, setQuestions] = useState<Question[]>([])
  const [currentScore, setCurrentScore] = useState(0)
  const [time, setTime] = useState(5400) // 90 minutes
  const [showResult, setShowResult] = useState(false)
  const [showReview, setShowReview] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  const loadQuestions = useCallback(async () => {
    try {
      const snap = await getDocs(collection(db, 'concours', selectedConcours, 'qcm'))
      const quizData: Question[] = []
      snap.forEach((doc) => {
        const d = doc.data()
        let correctAnswers: number[] = []
        if (Array.isArray(d.answer)) {
          correctAnswers = d.answer
        } else if (typeof d.answer === 'string' && d.answer.includes(',')) {
          correctAnswers = d.answer.split(',').map((x: string) => parseInt(x.trim()))
        } else {
          correctAnswers = [parseInt(d.answer)]
        }
        quizData.push({
          id: doc.id,
          question: d.question,
          options: d.options || [],
          correctAnswers,
          type: d.type || 'normal',
          explication: d.explication || '',
          userSelection: []
        })
      })
      setQuestions(quizData)
      if (quizData.length === 0) {
        toast.warning('Aucune question dans ce concours')
      }
    } catch (e) {
      console.error('Error loading questions:', e)
      toast.error('Erreur lors du chargement des questions')
    }
  }, [selectedConcours])

  useEffect(() => {
    loadQuestions()
  }, [loadQuestions])

  useEffect(() => {
    if (mode !== 'revision' && !submitted) {
      timerRef.current = setInterval(() => {
        setTime((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!)
            handleSubmit(true)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [mode, submitted])

  const selectOption = (qIdx: number, optIdx: number) => {
    if (submitted && mode !== 'revision') return
    
    setQuestions((prev) => {
      const updated = [...prev]
      const q = { ...updated[qIdx] }
      const isMulti = q.correctAnswers.length > 1
      
      if (isMulti) {
        const pos = q.userSelection.indexOf(optIdx)
        if (pos === -1) {
          q.userSelection = [...q.userSelection, optIdx]
        } else {
          q.userSelection = q.userSelection.filter((i) => i !== optIdx)
        }
      } else {
        q.userSelection = [optIdx]
      }
      
      updated[qIdx] = q
      return updated
    })

    // In revision mode, show answer immediately
    if (mode === 'revision') {
      setTimeout(() => {
        setQuestions((prev) => {
          const updated = [...prev]
          updated[qIdx] = { ...updated[qIdx], userSelection: prev[qIdx].userSelection }
          return updated
        })
      }, 300)
    }
  }

  useEffect(() => {
    if (mode !== 'examen_blanc') {
      let score = 0
      questions.forEach((q) => {
        if (q.userSelection.length > 0) {
          const correct = q.correctAnswers.slice().sort().join(',') === q.userSelection.slice().sort().join(',')
          if (correct) score++
        }
      })
      setCurrentScore(score)
    }
  }, [questions, mode])

  const handleSubmit = async (timeout = false) => {
    if (timerRef.current) clearInterval(timerRef.current)
    setSubmitted(true)
    
    let score = 0
    questions.forEach((q) => {
      if (q.correctAnswers.slice().sort().join(',') === q.userSelection.slice().sort().join(',')) {
        score++
      }
    })
    setCurrentScore(score)
    
    // Save result
    if (currentUser) {
      try {
        await addDoc(collection(db, 'resultats'), {
          pseudo: currentUser.pseudo,
          concours: selectedConcours,
          score,
          total: questions.length,
          pct: questions.length > 0 ? Math.round(score / questions.length * 100) : 0,
          mode,
          date: new Date()
        })
      } catch (e) {
        console.error('Error saving result:', e)
      }
    }
    
    setShowResult(true)
    if (timeout) {
      toast.warning('Temps ecoule ! Votre copie a ete soumise.')
    }
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  const pct = questions.length > 0 ? Math.round(currentScore / questions.length * 100) : 0

  if (showReview) {
    const correct = questions.filter(q => 
      q.correctAnswers.slice().sort().join(',') === q.userSelection.slice().sort().join(',')
    ).length
    const wrong = questions.length - correct

    return (
      <CustomCard>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif text-[18px] text-[var(--gold)]">📋 Corrections detaillees</h2>
          <button 
            onClick={() => setShowReview(false)}
            className="bg-transparent border border-[var(--border)] text-[var(--muted)] py-1.5 px-3 rounded-lg text-[12px] cursor-pointer"
          >
            ✕
          </button>
        </div>
        
        <div className="grid grid-cols-3 gap-2.5 mb-4">
          <div className="bg-[var(--surface2)] border border-[var(--border)] rounded-[10px] p-3 text-center">
            <div className="font-serif text-[22px] font-bold text-gradient-gold">{questions.length}</div>
            <div className="text-[11px] text-[var(--muted)] mt-1">Questions</div>
          </div>
          <div className="bg-[var(--surface2)] border border-[var(--border)] rounded-[10px] p-3 text-center">
            <div className="font-serif text-[22px] font-bold text-[var(--success)]">{correct}</div>
            <div className="text-[11px] text-[var(--muted)] mt-1">Correctes</div>
          </div>
          <div className="bg-[var(--surface2)] border border-[var(--border)] rounded-[10px] p-3 text-center">
            <div className="font-serif text-[22px] font-bold text-[var(--danger)]">{wrong}</div>
            <div className="text-[11px] text-[var(--muted)] mt-1">Incorrectes</div>
          </div>
        </div>

        <div className="max-h-[520px] overflow-y-auto">
          {questions.map((q, idx) => {
            const isCorrect = q.correctAnswers.slice().sort().join(',') === q.userSelection.slice().sort().join(',')
            return (
              <div 
                key={q.id}
                className={cn(
                  'bg-[var(--surface2)] border rounded-[10px] p-3.5 mb-3',
                  isCorrect ? 'border-[var(--success)] bg-[rgba(62,207,142,.06)]' : 'border-[var(--danger)] bg-[rgba(255,90,90,.06)]'
                )}
              >
                <div className="text-[13px] mb-2 font-medium">{idx + 1}. {q.question}</div>
                {q.options.map((opt, i) => (
                  <div 
                    key={i}
                    className={cn(
                      'text-[12px] mt-1',
                      q.correctAnswers.includes(i) ? 'text-[var(--success)] font-semibold' : 
                      q.userSelection.includes(i) && !q.correctAnswers.includes(i) ? 'text-[var(--danger)] line-through' : 
                      'text-[var(--muted)]'
                    )}
                  >
                    {String.fromCharCode(65 + i)}. {opt}
                    {q.correctAnswers.includes(i) && ' ✓'}
                    {q.userSelection.includes(i) && !q.correctAnswers.includes(i) && ' ✗'}
                  </div>
                ))}
                {q.explication && currentUser?.premium && (
                  <div className="mt-2 p-2.5 bg-[rgba(212,169,51,.08)] border border-[rgba(212,169,51,.2)] rounded-lg text-[12px] text-[#c9b870] leading-relaxed">
                    💡 {q.explication}
                  </div>
                )}
                {q.explication && !currentUser?.premium && (
                  <div className="mt-2 p-2.5 bg-[rgba(212,169,51,.08)] border border-[rgba(212,169,51,.2)] rounded-lg text-[12px] text-[var(--gold)]">
                    ⭐ Explication reservee aux membres Premium
                  </div>
                )}
              </div>
            )
          })}
        </div>
        
        <CustomButton variant="outline" onClick={() => setShowReview(false)} className="mt-3">
          ← Retour aux resultats
        </CustomButton>
      </CustomCard>
    )
  }

  if (showResult) {
    const getMessage = () => {
      if (pct >= 80) return { title: 'Excellent !', sub: 'Performance remarquable !' }
      if (pct >= 60) return { title: 'Bien joue !', sub: 'Continuez vos efforts.' }
      if (pct >= 40) return { title: 'Peut mieux faire', sub: 'Revisez les points faibles.' }
      return { title: 'A ameliorer', sub: 'Perseverez !' }
    }
    const msg = getMessage()

    return (
      <CustomCard className="text-center py-9">
        <div 
          className="w-[120px] h-[120px] mx-auto mb-5 rounded-full flex items-center justify-center"
          style={{
            background: `conic-gradient(var(--accent-light) 0deg ${pct * 3.6}deg, var(--surface2) 0deg)`
          }}
        >
          <div className="w-[108px] h-[108px] bg-[var(--surface)] rounded-full flex flex-col items-center justify-center">
            <div className="font-serif text-[38px] font-bold text-gradient-gold">{pct}</div>
            <div className="text-[11px] text-[var(--muted)]">points</div>
          </div>
        </div>
        <h2 className="font-serif text-[22px] mb-1.5">{msg.title}</h2>
        <p className="text-[var(--muted)] text-[14px]">{msg.sub}</p>
        <p className="text-[var(--muted)] text-[13px] mt-2">{currentScore}/{questions.length} reponses correctes</p>
        <div className="h-px bg-[var(--border)] my-5" />
        <CustomButton variant="primary" onClick={() => setShowReview(true)}>
          📋 Revision & Corrections
        </CustomButton>
        <CustomButton variant="outline" onClick={onFinish}>
          ← Retour
        </CustomButton>
      </CustomCard>
    )
  }

  return (
    <div className="animate-fade-up">
      {mode === 'examen_blanc' && (
        <div className="bg-gradient-to-r from-[rgba(212,169,51,.18)] to-[rgba(46,125,82,.1)] border border-[rgba(212,169,51,.4)] rounded-[var(--radius)] py-2.5 px-4 mb-2.5 text-center text-[13px] font-bold text-[var(--gold)] tracking-wide">
          🏫 EXAMEN BLANC — Conditions reelles · Score masque jusqu&apos;a la fin
        </div>
      )}
      
      {mode !== 'revision' && (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] p-4 flex items-center justify-between mb-3.5">
          <div>
            <div className="text-[11px] text-[var(--muted)]">⏱ Temps restant</div>
            <div className={cn(
              'font-serif text-[28px] font-bold text-gradient-gold',
              time < 300 && 'timer-urgent'
            )}>
              {formatTime(time)}
            </div>
            <div className="h-[3px] bg-[var(--surface2)] rounded-full overflow-hidden mt-2 w-full">
              <div 
                className="h-full bg-gradient-to-r from-[var(--accent)] to-[var(--gold)] rounded-full progress-fill"
                style={{ width: `${(time / 5400) * 100}%` }}
              />
            </div>
          </div>
          <div className="text-right">
            <div 
              className="font-serif text-[22px] font-bold text-[var(--gold)]"
              style={{ opacity: mode === 'examen_blanc' ? 0.3 : 1 }}
            >
              {mode === 'examen_blanc' ? '—' : currentScore} pts
            </div>
            <div className="text-[11px] text-[var(--muted)]">Score live</div>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {questions.map((q, idx) => {
          const isMulti = q.correctAnswers.length > 1
          const showAnswers = mode === 'revision' && q.userSelection.length > 0

          return (
            <div key={q.id} className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] p-5 animate-fade-up">
              <div className="flex gap-1.5 mb-2.5">
                <span className={cn(
                  'inline-block text-[10px] font-bold tracking-wide uppercase py-0.5 px-2.5 rounded-full',
                  q.type === 'expert' 
                    ? 'bg-[rgba(212,169,51,.15)] text-[var(--gold)] border border-[rgba(212,169,51,.3)]' 
                    : 'bg-[rgba(46,125,82,.15)] text-[var(--accent-light)] border border-[rgba(46,125,82,.3)]'
                )}>
                  {q.type === 'expert' ? '⭐ Expert' : '📝 Standard'}
                </span>
                {isMulti && (
                  <span className="inline-block text-[10px] font-bold tracking-wide uppercase py-0.5 px-2.5 rounded-full bg-[rgba(240,165,0,.15)] text-[var(--warn)] border border-[rgba(240,165,0,.3)]">
                    ✅ Plusieurs reponses
                  </span>
                )}
              </div>
              
              <div className="text-[15px] font-medium leading-relaxed mb-3.5">
                {idx + 1}. {q.question}
              </div>

              <div className="space-y-2">
                {q.options.map((opt, i) => {
                  const isSelected = q.userSelection.includes(i)
                  const isCorrect = q.correctAnswers.includes(i)
                  
                  return (
                    <button
                      key={i}
                      onClick={() => selectOption(idx, i)}
                      disabled={submitted && mode !== 'revision'}
                      className={cn(
                        'block w-full py-3 px-4 text-left bg-[var(--surface2)] border border-[var(--border)] rounded-[10px] text-[14px] cursor-pointer transition-all',
                        'hover:border-[var(--accent-light)] hover:bg-[rgba(46,125,82,.08)]',
                        isSelected && !showAnswers && 'border-[var(--gold)] bg-[rgba(212,169,51,.12)] text-[var(--gold-light)] font-semibold',
                        showAnswers && isCorrect && 'bg-[rgba(62,207,142,.15)] border-[var(--success)] text-[var(--success)]',
                        showAnswers && isSelected && !isCorrect && 'bg-[rgba(255,90,90,.15)] border-[var(--danger)] text-[var(--danger)]',
                        'disabled:cursor-default'
                      )}
                    >
                      {String.fromCharCode(65 + i)}. {opt}
                    </button>
                  )
                })}
              </div>

              {showAnswers && q.explication && (
                <div className="mt-2.5 p-3 bg-[rgba(212,169,51,.08)] border border-[rgba(212,169,51,.25)] rounded-[10px] text-[13px] text-[#c9b870] leading-relaxed animate-fade-up">
                  <div className="text-[10px] font-bold tracking-wide uppercase text-[var(--gold)] mb-1">💡 Explication</div>
                  {currentUser?.premium ? q.explication : (
                    <span className="text-[var(--gold)]">⭐ Reserve aux membres Premium</span>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {mode !== 'revision' && questions.length > 0 && (
        <CustomButton 
          variant="success" 
          onClick={() => {
            if (confirm('Etes-vous sur de vouloir soumettre vos reponses ?')) {
              handleSubmit(false)
            }
          }}
          className="mt-4"
        >
          ✅ Terminer & Soumettre
        </CustomButton>
      )}

      {mode === 'revision' && (
        <CustomButton variant="outline" onClick={onFinish} className="mt-4">
          ← Retour a la selection
        </CustomButton>
      )}
    </div>
  )
}
