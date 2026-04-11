export interface User {
  pseudo: string
  premium: boolean
  nom?: string
}

export interface Compte {
  pseudo: string
  nom?: string
  password: string
  actif: boolean
  demande?: boolean
  createdAt?: Date
}

export interface Question {
  id: string
  question: string
  options: string[]
  correctAnswers: number[]
  type: 'normal' | 'expert'
  explication: string
  userSelection: number[]
}

export interface QuizResult {
  pseudo: string
  concours: string
  score: number
  total: number
  pct: number
  mode: 'quiz' | 'revision' | 'examen_blanc'
  date: Date
}

export interface Resource {
  id: string
  titre: string
  type: 'pdf' | 'video' | 'text'
  url?: string
  contenu?: string
  premiumOnly: boolean
  date: Date
}

export interface ConfigMessage {
  titre: string
  texte: string
  actif: boolean
}
