import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'

const TOAST_STYLES = {
  success: {
    container: 'border-emerald-200 bg-white text-slate-900 shadow-lg shadow-emerald-950/5',
    iconWrap: 'bg-emerald-50 text-emerald-600',
    Icon: CheckCircle2,
  },
  error: {
    container: 'border-rose-200 bg-white text-slate-900 shadow-lg shadow-rose-950/5',
    iconWrap: 'bg-rose-50 text-rose-600',
    Icon: AlertCircle,
  },
  warning: {
    container: 'border-amber-200 bg-white text-slate-900 shadow-lg shadow-amber-950/5',
    iconWrap: 'bg-amber-50 text-amber-600',
    Icon: TriangleAlert,
  },
  info: {
    container: 'border-indigo-200 bg-white text-slate-900 shadow-lg shadow-indigo-950/5',
    iconWrap: 'bg-indigo-50 text-indigo-600',
    Icon: Info,
  },
}

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 bottom-4 z-50 flex flex-col gap-2 sm:inset-x-auto sm:top-4 sm:right-4 sm:bottom-auto sm:w-96"
    >
      {toasts.map((toast) => {
        const style = TOAST_STYLES[toast.type] ?? TOAST_STYLES.info
        const { Icon } = style

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto animate-toast-in flex items-start gap-3 rounded-xl border p-3.5 ${style.container}`}
          >
            <div className={`mt-0.5 shrink-0 rounded-lg p-1.5 ${style.iconWrap}`}>
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Cerrar notificación"
              className="shrink-0 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
