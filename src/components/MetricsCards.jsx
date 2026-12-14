import { AlertTriangle, BookOpenCheck, ClipboardList, Users } from 'lucide-react'

export function MetricsCards({
  totalLearnersPending,
  criticalLearnersCount,
  totalPendingEvaluations,
  totalAllEvaluations,
  topBacklogCompetency,
  onSelectTopCompetency,
}) {
  const pendingRate =
    totalAllEvaluations > 0
      ? Math.round((totalPendingEvaluations / totalAllEvaluations) * 100)
      : 0

  return (
    <section
      aria-label="Resumen de evaluaciones pendientes"
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {/* Card 1: Total de aprendices con pendientes */}
      <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Aprendices con pendientes
            </p>
            <p className="tabular-nums mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              {totalLearnersPending}
            </p>
          </div>
          <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
            <Users className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          {criticalLearnersCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 font-semibold text-rose-700">
              <AlertTriangle className="h-3.5 w-3.5" />
              {criticalLearnersCount}{' '}
              {criticalLearnersCount === 1 ? 'caso crítico (>3)' : 'casos críticos (>3)'}
            </span>
          ) : (
            <span className="text-slate-500">Sin casos críticos (&gt;3 competencias)</span>
          )}
        </div>
      </article>

      {/* Card 2: Total de evaluaciones por calificar */}
      <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Evaluaciones por calificar
            </p>
            <p className="tabular-nums mt-2 text-3xl font-extrabold tracking-tight text-amber-600">
              {totalPendingEvaluations}
            </p>
          </div>
          <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
            <ClipboardList className="h-5 w-5" />
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          {totalAllEvaluations > 0 ? (
            <>
              <span className="font-semibold text-slate-700">{pendingRate}%</span> de{' '}
              <span className="tabular-nums font-semibold text-slate-700">
                {totalAllEvaluations}
              </span>{' '}
              registros en la ficha
            </>
          ) : (
            'Carga una ficha para analizar registros'
          )}
        </p>
      </article>

      {/* Card 3: Competencia con más atrasos */}
      <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:col-span-2 sm:p-5 lg:col-span-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Competencia con más atrasos
            </p>
            {topBacklogCompetency ? (
              <button
                type="button"
                onClick={() => onSelectTopCompetency?.(topBacklogCompetency.name)}
                title="Clic para filtrar por esta competencia"
                className="mt-2 line-clamp-2 text-left text-sm font-bold leading-snug text-slate-900 transition-colors hover:text-indigo-600 sm:text-base"
              >
                {topBacklogCompetency.name}
              </button>
            ) : (
              <p className="mt-2 text-sm font-semibold text-slate-400">Sin atrasos pendientes</p>
            )}
          </div>
          <div className="shrink-0 rounded-xl bg-rose-50 p-2.5 text-rose-600">
            <BookOpenCheck className="h-5 w-5" />
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          {topBacklogCompetency ? (
            <>
              <span className="tabular-nums font-semibold text-rose-700">
                {topBacklogCompetency.count} evaluaciones
              </span>{' '}
              ({topBacklogCompetency.learnerCount}{' '}
              {topBacklogCompetency.learnerCount === 1 ? 'aprendiz' : 'aprendices'}) ·{' '}
              <button
                type="button"
                onClick={() => onSelectTopCompetency?.(topBacklogCompetency.name)}
                className="font-semibold text-indigo-600 hover:underline"
              >
                Filtrar
              </button>
            </>
          ) : (
            'Todos los juicios evaluativos están al día'
          )}
        </p>
      </article>
    </section>
  )
}
