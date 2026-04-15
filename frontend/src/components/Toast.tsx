import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useToast } from '../context/ToastContext'

export default function ToastContainer() {
  const { toasts, removeToast } = useToast()

  if (toasts.length === 0) return null

  return (
    <div className="fixed top-6 right-6 z-[200] flex flex-col gap-3 pointer-events-none">
      {toasts.map(t => (
        <div
          key={t.id}
          className={`flex items-center gap-4 px-5 py-4 rounded-2xl shadow-2xl border bg-white dark:bg-slate-900 animate-in slide-in-from-right-full duration-300 pointer-events-auto ${
            t.type === 'error'
              ? 'border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400'
              : t.type === 'info'
              ? 'border-blue-100 dark:border-blue-900/30 text-blue-600 dark:text-blue-400'
              : 'border-emerald-100 dark:border-emerald-900/30 text-emerald-600 dark:text-emerald-400'
          }`}
        >
          {t.type === 'error' ? (
            <AlertCircle size={18} className="shrink-0" />
          ) : t.type === 'info' ? (
            <Info size={18} className="shrink-0" />
          ) : (
            <CheckCircle2 size={18} className="shrink-0" />
          )}
          <span className="text-sm font-bold tracking-tight max-w-xs text-slate-700 dark:text-slate-200">
            {t.message}
          </span>
          <button
            onClick={() => removeToast(t.id)}
            className="ml-1 opacity-30 hover:opacity-70 transition-opacity shrink-0"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}
