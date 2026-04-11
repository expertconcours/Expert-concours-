import { initializeApp, getApps } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

const firebaseConfig = {
  apiKey: "AIzaSyADZA1tVSAOy9gDqgKgRH_Yf_SWa0FHrX4",
  authDomain: "expert-concours-91022.firebaseapp.com",
  projectId: "expert-concours-91022",
  storageBucket: "expert-concours-91022.firebasestorage.app",
  messagingSenderId: "7896521975",
  appId: "1:7896521975:web:82fb8016c98365cb9f47f2"
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]
export const db = getFirestore(app)
export const storage = getStorage(app)

export async function sha256(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message)
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}
