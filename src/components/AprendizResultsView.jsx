import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  User,
  XCircle,
} from 'lucide-react'

function EvaluatedBadge({ estado }) {
  if (estado === 'NO APROBADO') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-800">
        <XCircle className="h-3.5 w-3.5" />
        No Aprobado
      </span>
    )
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
      <CheckCircle2 className="h-3.5 w-3.5" />
      Aprobado
    </span>
  )
}

export function AprendizResultsView({ learner, ficha, onBack, onExportLearner }) {
  const [evaluatedFilter, setEvaluatedFilter] = useState('all') // 'all' | 'APROBADO' | 'NO APROBADO'

  const { evaluatedRows, pendingRows, aprobadosCount, noAprobadosCount } = useMemo(() => {
    const evaluated = []
    const pending = []
    let aprobados = 0
    let noAprobados = 0

    for (const row of learner?.rows ?? []) {
      if (row.estado_evaluacion === 'POR EVALUAR') {
        pending.push(row)
      } else {
        evaluated.push(row)
        if (row.estado_evaluacion === 'APROBADO') aprobados += 1
        else if (row.estado_evaluacion === 'NO APROBADO') noAprobados += 1
      }
    }

    return {
      evaluatedRows: evaluated,
      pendingRows: pending,
      aprobadosCount: aprobados,
      noAprobadosCount: noAprobados,
    }
  }, [learner])

  const filteredEvaluated = useMemo(() => {
    if (evaluatedFilter === 'all') return evaluatedRows
    return evaluatedRows.filter((r) => r.estado_evaluacion === evaluatedFilter)
  }, [evaluatedRows, evaluatedFilter])

  if (!learner) return null

  return (
    <div className="space-y-4">
      {/* Tarjeta resumen del aprendiz seleccionado */}
      <section className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <User className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-950 sm:text-lg">
                {learner.nombre_aprendiz}
              </h2>
              <p className="mt-0.5 font-mono text-xs text-slate-500">
                Documento: {learner.documento}
                {ficha ? ` · Ficha ${ficha.numero_ficha}` : ''}
                {ficha?.programa ? ` (${ficha.programa})` : ''}
              </p>

              <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-900">
                  {aprobadosCount} Aprobados
                </span>
                <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-bold text-rose-900">
                  {noAprobadosCount} Desaprobados
                </span>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-900">
                  {pendingRows.length} Sin evaluar
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onExportLearner && (
              <>
                <button
                  type="button"
                  onClick={() => onExportLearner(learner, 'xlsx')}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700"
                >
                  <Download className="h-4 w-4" />
                  Reporte Excel
                </button>
                <button
                  type="button"
                  onClick={() => onExportLearner(learner, 'csv')}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onBack}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver al listado general
            </button>
          </div>
        </div>
      </section>

      {/* Secciones separadas: Evaluados vs Aún no evaluados */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Sección 1: Resultados Evaluados (Aprobados y Desaprobados) */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-100 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-950 sm:text-base">
                  1. Resultados Evaluados
                </h3>
                <p className="text-xs text-slate-500">
                  Aprobados ({aprobadosCount}) y No Aprobados ({noAprobadosCount})
                </p>
              </div>
              <span className="tabular-nums rounded-full bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                {evaluatedRows.length}
              </span>
            </div>

            {evaluatedRows.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setEvaluatedFilter('all')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    evaluatedFilter === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Todos ({evaluatedRows.length})
                </button>
                <button
                  type="button"
                  onClick={() => setEvaluatedFilter('APROBADO')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    evaluatedFilter === 'APROBADO'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-white text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-50'
                  }`}
                >
                  Aprobados ({aprobadosCount})
                </button>
                <button
                  type="button"
                  onClick={() => setEvaluatedFilter('NO APROBADO')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    evaluatedFilter === 'NO APROBADO'
                      ? 'bg-rose-700 text-white'
                      : 'bg-white text-rose-800 ring-1 ring-rose-200 hover:bg-rose-50'
                  }`}
                >
                  Desaprobados ({noAprobadosCount})
                </button>
              </div>
            )}
          </div>

          <div className="max-h-[560px] flex-1 overflow-y-auto p-3.5">
            {filteredEvaluated.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-500">
                No hay resultados evaluados en esta categoría.
              </p>
            ) : (
              <ul className="space-y-2">
                {filteredEvaluated.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-white p-3 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold leading-snug text-slate-900 sm:text-sm">
                        {row.competencia}
                      </p>
                      {row.resultado_aprendizaje && (
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {row.resultado_aprendizaje}
                        </p>
                      )}
                    </div>
                    <EvaluatedBadge estado={row.estado_evaluacion} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Sección 2: Resultados Aún No Evaluados */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-xs">
          <div className="flex items-center justify-between gap-2 border-b border-amber-100 bg-amber-50/70 p-4">
            <div>
              <h3 className="text-sm font-bold text-amber-950 sm:text-base">
                2. Aún No Evaluados (Pendientes)
              </h3>
              <p className="text-xs text-amber-800/80">
                Resultados de aprendizaje con juicio pendiente por calificar
              </p>
            </div>
            <span className="tabular-nums rounded-full bg-amber-600 px-2.5 py-1 text-xs font-bold text-white">
              {pendingRows.length}
            </span>
          </div>

          <div className="max-h-[560px] flex-1 overflow-y-auto p-3.5">
            {pendingRows.length === 0 ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600" />
                <p className="mt-2 text-xs font-semibold text-slate-700">
                  Este aprendiz no tiene resultados pendientes por evaluar.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {pendingRows.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-col gap-2 rounded-xl border border-amber-200/80 bg-amber-50/30 p-3 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold leading-snug text-slate-900 sm:text-sm">
                        {row.competencia}
                      </p>
                      {row.resultado_aprendizaje && (
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {row.resultado_aprendizaje}
                        </p>
                      )}
                    </div>
                    <span className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full border border-rose-200 bg-white px-2.5 py-1 text-xs font-bold text-rose-800">
                      <Clock className="h-3.5 w-3.5 text-amber-600" />
                      Por Evaluar
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
