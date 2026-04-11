'use client'

import { cn } from '@/lib/utils'
import { type ReactNode, type ButtonHTMLAttributes } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
  title?: string
  icon?: string
}

export function CustomCard({ children, className, title, icon }: CardProps) {
  return (
    <div className={cn(
      'bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] p-5 mb-3.5',
      className
    )}>
      {title && (
        <div className="flex items-center gap-2 font-bold text-[13px] text-[var(--gold)] uppercase tracking-[1.5px] mb-3.5">
          {icon && <span>{icon}</span>}
          {title}
        </div>
      )}
      {children}
    </div>
  )
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'gold' | 'success' | 'danger' | 'outline' | 'warn'
  children: ReactNode
  loading?: boolean
}

export function CustomButton({ 
  variant = 'primary', 
  children, 
  className, 
  loading,
  disabled,
  ...props 
}: ButtonProps) {
  const variants = {
    primary: 'bg-gradient-to-r from-[var(--accent)] to-[var(--accent-light)] text-white shadow-[0_4px_18px_rgba(46,125,82,.35)]',
    gold: 'bg-gradient-to-r from-[var(--gold)] to-[var(--gold-light)] text-[#0d1a12] shadow-[0_4px_18px_rgba(212,169,51,.3)]',
    success: 'bg-gradient-to-r from-[var(--success)] to-[#059669] text-white',
    danger: 'bg-gradient-to-r from-[var(--danger)] to-[#c0392b] text-white',
    outline: 'bg-transparent text-[var(--text)] border border-[var(--border)] hover:border-[var(--accent-light)] hover:text-[var(--accent-light)]',
    warn: 'bg-gradient-to-r from-[var(--warn)] to-[#e67e22] text-white',
  }

  return (
    <button
      className={cn(
        'flex items-center justify-center gap-2 w-full py-3.5 border-none rounded-xl font-semibold text-[15px] cursor-pointer transition-all mb-2 tracking-[0.3px]',
        'active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed',
        variants[variant],
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      )}
      {children}
    </button>
  )
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
}

export function CustomInput({ label, className, ...props }: InputProps) {
  return (
    <div className="mb-2.5">
      {label && (
        <label className="block text-[12px] text-[var(--muted)] mb-1 mt-1.5">
          {label}
        </label>
      )}
      <input
        className={cn(
          'w-full bg-[var(--surface2)] border border-[var(--border)] rounded-[10px] py-3 px-4 text-[var(--text)] text-[15px] outline-none transition-all',
          'focus:border-[var(--accent-light)] focus:shadow-[0_0_0_3px_rgba(46,125,82,.15)]',
          'placeholder:text-[var(--muted)]',
          className
        )}
        {...props}
      />
    </div>
  )
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  options: { value: string; label: string }[]
}

export function CustomSelect({ label, options, className, ...props }: SelectProps) {
  return (
    <div className="mb-2.5">
      {label && (
        <label className="block text-[12px] text-[var(--muted)] mb-1 mt-1.5">
          {label}
        </label>
      )}
      <select
        className={cn(
          'w-full bg-[var(--surface2)] border border-[var(--border)] rounded-[10px] py-3 px-4 text-[var(--text)] text-[15px] outline-none transition-all cursor-pointer',
          'focus:border-[var(--accent-light)] focus:shadow-[0_0_0_3px_rgba(46,125,82,.15)]',
          className
        )}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  )
}

interface BadgeProps {
  variant: 'actif' | 'inactif' | 'premium'
  children: ReactNode
}

export function Badge({ variant, children }: BadgeProps) {
  const variants = {
    actif: 'bg-[rgba(62,207,142,.15)] text-[var(--success)] border-[rgba(62,207,142,.3)]',
    inactif: 'bg-[rgba(255,90,90,.15)] text-[var(--danger)] border-[rgba(255,90,90,.3)]',
    premium: 'bg-[rgba(212,169,51,.15)] text-[var(--gold)] border-[rgba(212,169,51,.3)]',
  }

  return (
    <span className={cn(
      'inline-flex items-center gap-1 text-[11px] font-semibold py-0.5 px-2.5 rounded-full border',
      variants[variant]
    )}>
      {children}
    </span>
  )
}

interface StatItemProps {
  value: string | number
  label: string
  color?: string
}

export function StatItem({ value, label, color }: StatItemProps) {
  return (
    <div className="bg-[var(--surface2)] border border-[var(--border)] rounded-[10px] p-4 text-center">
      <div 
        className="font-serif text-[28px] font-bold text-gradient-gold"
        style={color ? { color } : undefined}
      >
        {value}
      </div>
      <div className="text-[12px] text-[var(--muted)] mt-1">{label}</div>
    </div>
  )
}
