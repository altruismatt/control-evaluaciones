import { AlertOctagon, Filter } from 'lucide-react'

export function CriticalAlertBanner({
  criticalLearners,
  onlyCritical,
  onToggleOnlyCritical,
}) {
  if (!criticalLearners || criticalLearners.length === 0) return null

  const previewNames = criticalLearners
    .slice(0, 3)
    .map((l) => `${l.nombre_aprendiz} (${l.competencyCount} comp.)`)
    .join(' · ')

  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-linear-to-r from-rose-50 via-white to-amber-50/60 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div className="mt-0.5 shrink-0 rounded-xl bg-rose-100 p-2 text-rose-700">
          <AlertOctagon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-rose-950">
            Alerta Crítica: {criticalLearners.length}{' '}
            {criticalLearners.length === 1
              ? 'aprendiz tiene más de 3 competencias pendientes'
              : 'aprendices tienen más de 3 competencias pendientes'}
          </p>
          <p className="mt-0.5 line-clamp-2 text-xs text-rose-800/90 sm:truncate">
            {previewNames}
            {criticalLearners.length > 3 ? ` y ${criticalLearners.length - 3} más` : ''}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onToggleOnlyCritical}
        className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
          onlyCritical
            ? 'bg-rose-700 text-white shadow-xs hover:bg-rose-800'
            : 'border border-rose-300 bg-white text-rose-800 hover:bg-rose-50'
        }`}
      >
        <Filter className="h-3.5 w-3.5" />
        {onlyCritical ? 'Mostrando solo críticos (Quitar)' : 'Ver solo casos críticos (>3)'}
      </button>
    </div>
  )
}
