'use client'

import { useState } from 'react'
import { doc, getDoc, updateDoc, setDoc } from 'firebase/firestore'
import { db, sha256 } from '@/lib/firebase'
import { useApp } from '@/contexts/app-context'
import { CustomCard, CustomButton, CustomInput } from '@/components/ui-custom'
import { toast } from 'sonner'

export function LoginForm() {
  const { setCurrentUser } = useApp()
  const [mode, setMode] = useState<'login' | 'register' | 'pending'>('login')
  const [loading, setLoading] = useState(false)
  
  const [loginData, setLoginData] = useState({ pseudo: '', password: '' })
  const [registerData, setRegisterData] = useState({ 
    nom: '', 
    pseudo: '', 
    password: '', 
    password2: '' 
  })

  const handleLogin = async () => {
    if (!loginData.pseudo || !loginData.password) {
      toast.error('Remplissez pseudo et mot de passe')
      return
    }
    
    setLoading(true)
    try {
      const snap = await getDoc(doc(db, 'comptes', loginData.pseudo))
      if (!snap.exists()) {
        toast.error('Compte introuvable. Contactez l\'administration.')
        return
      }
      
      const compte = snap.data()
      const mdpHash = await sha256(loginData.password)
      const mdpOk = compte.password === mdpHash || compte.password === loginData.password
      
      if (!mdpOk) {
        toast.error('Mot de passe incorrect.')
        return
      }
      
      // Migrate plain password to hash
      if (compte.password === loginData.password) {
        await updateDoc(doc(db, 'comptes', loginData.pseudo), { password: mdpHash })
      }
      
      if (!compte.actif) {
        toast.error('Compte non active. Contactez l\'administration.')
        return
      }
      
      // Check premium status
      const premSnap = await getDoc(doc(db, 'premium', loginData.pseudo))
      let premiumValide = premSnap.exists() && premSnap.data().actif
      
      if (premiumValide && premSnap.data().expiration) {
        const exp = premSnap.data().expiration.toDate 
          ? premSnap.data().expiration.toDate() 
          : new Date(premSnap.data().expiration)
        if (new Date() > exp) {
          premiumValide = false
          await updateDoc(doc(db, 'premium', loginData.pseudo), { actif: false })
        }
      }
      
      setCurrentUser({ pseudo: loginData.pseudo, premium: premiumValide })
      toast.success(`Bienvenue, ${loginData.pseudo} !`)
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async () => {
    if (!registerData.nom || !registerData.pseudo || !registerData.password || !registerData.password2) {
      toast.error('Remplissez tous les champs')
      return
    }
    if (registerData.password !== registerData.password2) {
      toast.error('Les mots de passe ne correspondent pas')
      return
    }
    if (registerData.password.length < 4) {
      toast.error('Mot de passe trop court (min. 4 caracteres)')
      return
    }
    
    setLoading(true)
    try {
      const exist = await getDoc(doc(db, 'comptes', registerData.pseudo))
      if (exist.exists()) {
        toast.error('Ce pseudo est deja utilise')
        return
      }
      
      const mdpHash = await sha256(registerData.password)
      await setDoc(doc(db, 'comptes', registerData.pseudo), {
        nom: registerData.nom,
        pseudo: registerData.pseudo,
        password: mdpHash,
        actif: false,
        demande: true,
        createdAt: new Date()
      })
      
      setMode('pending')
      toast.success('Demande envoyee ! En attente d\'approbation.')
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Erreur inconnue'
      toast.error(`Erreur : ${errorMessage}`)
    } finally {
      setLoading(false)
    }
  }

  if (mode === 'pending') {
    return (
      <CustomCard>
        <div className="text-center py-5">
          <div className="text-5xl mb-3">⏳</div>
          <h2 className="font-serif text-xl text-[var(--gold)] mb-2">Demande envoyee !</h2>
          <p className="text-[var(--muted)] text-[13px] leading-relaxed">
            Votre inscription est en attente d&apos;approbation. Revenez vous connecter une fois approuve.
          </p>
        </div>
      </CustomCard>
    )
  }

  if (mode === 'register') {
    return (
      <CustomCard title="Demande d'inscription" icon="📝">
        <p className="text-[var(--muted)] text-[13px] mb-3.5 leading-relaxed">
          Votre demande sera examinee par l&apos;administration.
        </p>
        <CustomInput
          placeholder="Votre nom complet"
          value={registerData.nom}
          onChange={(e) => setRegisterData({ ...registerData, nom: e.target.value })}
        />
        <CustomInput
          placeholder="Choisissez un pseudo"
          value={registerData.pseudo}
          onChange={(e) => setRegisterData({ ...registerData, pseudo: e.target.value })}
        />
        <CustomInput
          type="password"
          placeholder="Mot de passe (min. 4 caracteres)"
          value={registerData.password}
          onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
        />
        <CustomInput
          type="password"
          placeholder="Confirmez le mot de passe"
          value={registerData.password2}
          onChange={(e) => setRegisterData({ ...registerData, password2: e.target.value })}
        />
        <CustomButton variant="gold" onClick={handleRegister} loading={loading}>
          📤 Envoyer la demande
        </CustomButton>
        <CustomButton variant="outline" onClick={() => setMode('login')} className="mt-1">
          ← Retour
        </CustomButton>
      </CustomCard>
    )
  }

  return (
    <CustomCard title="Connexion Candidat" icon="🔐">
      <p className="text-[var(--muted)] text-[13px] mb-3.5 leading-relaxed">
        Seuls les candidats approuves peuvent acceder a la plateforme.
      </p>
      <CustomInput
        placeholder="Votre pseudo"
        value={loginData.pseudo}
        onChange={(e) => setLoginData({ ...loginData, pseudo: e.target.value })}
      />
      <CustomInput
        type="password"
        placeholder="Mot de passe"
        value={loginData.password}
        onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
      />
      <CustomButton variant="primary" onClick={handleLogin} loading={loading}>
        Se connecter →
      </CustomButton>
      <CustomButton variant="outline" onClick={() => setMode('register')} className="mt-1">
        📝 Pas encore inscrit ? S&apos;inscrire
      </CustomButton>
    </CustomCard>
  )
}
