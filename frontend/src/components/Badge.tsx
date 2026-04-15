import type { ReactNode } from 'react'

const styles: Record<string, string> = {
  default: 'bg-slate-100 dark:bg-slate-800 text-slate-500',
  high: 'bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400',
  medium: 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400',
  low: 'bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400',
  done: 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400',
  in_progress: 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400',
  todo: 'bg-slate-100 dark:bg-slate-800 text-slate-400',
}

export default function Badge({
  children,
  variant = 'default',
}: {
  children: ReactNode
  variant?: string
}) {
  return (
    <span
      className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${styles[variant] ?? styles.default}`}
    >
      {children}
    </span>
  )
}
