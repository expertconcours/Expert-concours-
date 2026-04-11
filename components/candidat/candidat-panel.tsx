'use client'

import { useState } from 'react'
import { useApp } from '@/contexts/app-context'
import { LoginForm } from './login-form'
import { QuizSelection } from './quiz-selection'
import { Quiz } from './quiz'

type QuizMode = 'quiz' | 'revision' | 'examen_blanc'

export function CandidatPanel() {
  const { currentUser } = useApp()
  const [quizMode, setQuizMode] = useState<QuizMode | null>(null)

  if (!currentUser) {
    return <LoginForm />
  }

  if (quizMode) {
    return (
      <Quiz 
        mode={quizMode} 
        onFinish={() => setQuizMode(null)} 
      />
    )
  }

  return (
    <QuizSelection 
      onStartQuiz={(mode) => setQuizMode(mode)} 
    />
  )
}
