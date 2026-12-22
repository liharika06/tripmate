import React, { useEffect } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => onDismiss?.(), 3800)
    return () => clearTimeout(timer)
  }, [toast, onDismiss])

  if (!toast) return null

  const styles = {
    success: 'bg-emerald-950/90 border-emerald-400/40 text-emerald-50',
    error: 'bg-rose-950/90 border-rose-400/40 text-rose-50',
    info: 'bg-navy-900/95 border-skybrand-400/40 text-sky-50',
  }

  const Icon =
    toast.type === 'error'
      ? AlertCircle
      : toast.type === 'info'
        ? Info
        : CheckCircle2

  const iconColor =
    toast.type === 'error'
      ? 'text-rose-400'
      : toast.type === 'info'
        ? 'text-skybrand-400'
        : 'text-emerald-400'

  return (
    <div className="no-print fixed top-20 right-4 sm:right-6 z-50 max-w-sm animate-fade-in-up">
      <div
        className={`flex items-start gap-3 px-4 py-3.5 rounded-2xl border backdrop-blur-xl shadow-2xl ${
          styles[toast.type] || styles.info
        }`}
      >
        <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} />
        <div className="text-sm leading-snug flex-1">
          {toast.title && <p className="font-bold">{toast.title}</p>}
          <p className="opacity-90">{toast.message}</p>
        </div>
        <button
          onClick={onDismiss}
          className="p-0.5 rounded-lg opacity-70 hover:opacity-100"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
