'use client'

import { useApp } from '@/contexts/app-context'
import { CustomCard } from '@/components/ui-custom'

const features = [
  {
    icon: '🏫',
    title: 'Mode Examen Blanc complet',
    description: 'Simulez les vraies conditions du concours : minuterie reelle, score masque, resultats a la fin.'
  },
  {
    icon: '📖',
    title: 'Mode Revision libre (sans timer)',
    description: 'Revisez a votre rythme avec correction immediate apres chaque reponse.'
  },
  {
    icon: '💡',
    title: 'Explications detaillees',
    description: 'Accedez aux explications completes apres chaque quiz pour comprendre vos erreurs.'
  },
  {
    icon: '📚',
    title: 'Ressources exclusives',
    description: 'PDFs, fiches de revision et videos reserves aux membres Premium.'
  },
  {
    icon: '📊',
    title: 'Historique & Statistiques personnelles',
    description: 'Suivez votre progression quiz apres quiz, identifiez vos points faibles.'
  },
  {
    icon: '🏆',
    title: 'Concours exclusifs',
    description: 'Concours blancs supplementaires pour s\'entrainer davantage.'
  }
]

export function PremiumPanel() {
  const { currentUser } = useApp()

  return (
    <>
      <div className="text-center py-7 px-4 bg-gradient-to-r from-[rgba(212,169,51,.12)] to-[rgba(46,125,82,.08)] border border-[rgba(212,169,51,.25)] rounded-[var(--radius)] mb-3.5">
        <div className="text-[40px] mb-2.5">⭐</div>
        <h2 className="font-serif text-[24px] font-extrabold text-gradient-gold mb-2">
          Passez Premium
        </h2>
        <p className="text-[var(--muted)] text-[13px] leading-relaxed max-w-[320px] mx-auto">
          Accedez a tous les avantages exclusifs pour maximiser vos chances de reussite.
        </p>
      </div>

      <CustomCard title="Ce que vous obtenez" icon="🎯">
        <div className="flex flex-col gap-2.5">
          {features.map((f, i) => (
            <div 
              key={i}
              className="flex items-start gap-3 p-3 bg-[var(--surface2)] rounded-[10px] border border-[var(--border)]"
            >
              <div className="text-[22px] min-w-[28px]">{f.icon}</div>
              <div>
                <div className="font-bold text-[14px]">{f.title}</div>
                <div className="text-[12px] text-[var(--muted)] mt-0.5 leading-relaxed">
                  {f.description}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CustomCard>

      <CustomCard title="Votre statut" icon="📋">
        {!currentUser ? (
          <div className="text-center py-4 text-[var(--muted)] text-[13px]">
            Connectez-vous pour voir votre statut Premium.
          </div>
        ) : currentUser.premium ? (
          <div className="flex items-center gap-3 p-3.5 bg-[rgba(212,169,51,.1)] border border-[rgba(212,169,51,.3)] rounded-[10px]">
            <div className="text-[28px]">⭐</div>
            <div>
              <div className="font-bold text-[var(--gold)] text-[15px]">Membre Premium actif</div>
              <div className="text-[12px] text-[var(--muted)] mt-0.5">
                Vous beneficiez de tous les avantages Premium.
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 p-3.5 bg-[rgba(255,90,90,.06)] border border-[rgba(255,90,90,.2)] rounded-[10px]">
            <div className="text-[28px]">🔓</div>
            <div>
              <div className="font-bold text-[15px]">Acces Standard</div>
              <div className="text-[12px] text-[var(--muted)] mt-0.5">
                Contactez l&apos;administration pour passer Premium.
              </div>
            </div>
          </div>
        )}
      </CustomCard>

      <div className="text-center py-5 px-4 bg-[rgba(212,169,51,.06)] border border-[rgba(212,169,51,.2)] rounded-[var(--radius)]">
        <div className="text-[15px] font-semibold text-[var(--gold)] mb-1.5">Interesse(e) ?</div>
        <p className="text-[13px] text-[var(--muted)] leading-relaxed mb-3.5">
          Contactez l&apos;administration via WhatsApp pour activer votre acces Premium.
        </p>
        <a 
          href="https://wa.me/22656224994" 
          target="_blank" 
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-gradient-to-r from-[#25D366] to-[#128C7E] text-white py-2.5 px-5 rounded-full text-[13px] font-semibold no-underline"
        >
          📱 WhatsApp : +226 56 22 49 94
        </a>
      </div>
    </>
  )
}
