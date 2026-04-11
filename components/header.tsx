'use client'

export function Header() {
  return (
    <header className="text-center py-8">
      <div className="inline-flex items-center gap-2 bg-gradient-to-r from-[var(--accent)] to-[var(--accent-light)] px-3.5 py-1.5 rounded-full text-[10px] font-semibold tracking-[2.5px] uppercase mb-3">
        <span>Plateforme Officielle</span>
      </div>
      <h1 className="font-serif text-[clamp(28px,7vw,36px)] font-extrabold leading-tight text-gradient">
        Expert<br />Concours
      </h1>
      <p className="text-[var(--muted)] text-[13px] mt-2">
        Preparez-vous. Excellez. Reussissez.
      </p>
    </header>
  )
}
