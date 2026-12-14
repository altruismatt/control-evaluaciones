import { useState } from 'react'
import { AlertTriangle, Clock } from 'lucide-react'

const PAGE_STEP = 50

function StatusBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-linear-to-r from-rose-50 to-amber-50 px-2.5 py-1 text-xs font-bold text-rose-800">
      <Clock className="h-3.5 w-3.5 text-amber-600" />
      Por Evaluar
    </span>
  )
}

export function PendingDetailView({ rows, learnerCompetencyCounts }) {
  const [pagination, setPagination] = useState({ rowsRef: rows, limit: PAGE_STEP })
  const visibleLimit = pagination.rowsRef === rows ? pagination.limit : PAGE_STEP

  const visibleRows = rows.slice(0, visibleLimit)
  const hasMore = rows.length > visibleLimit

  return (
    <div className="space-y-3">
      {/* Vista móvil (Tarjetas Mobile-First) */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {visibleRows.map((row) => {
          const learnerKey = `${row.documento}::${row.nombre_aprendiz}`.toLowerCase()
          const compCount = learnerCompetencyCounts.get(learnerKey) ?? 1
          const isCritical = compCount > 3

          return (
            <article
              key={row.id}
              className={`rounded-2xl border bg-white p-4 shadow-xs ${
                isCritical ? 'border-rose-200 ring-1 ring-rose-100' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900">{row.nombre_aprendiz}</h3>
                  <p className="mt-0.5 font-mono text-xs text-slate-500">Doc: {row.documento}</p>
                </div>
                <div className="shrink-0">
                  <StatusBadge />
                </div>
              </div>

              <div className="mt-3 rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  Competencia / Evaluación pendiente
                </p>
                <p className="mt-0.5 text-sm font-semibold leading-snug text-slate-800">
                  {row.competencia}
                </p>
                {row.resultado_aprendizaje && (
                  <p className="mt-1 text-xs text-slate-600">{row.resultado_aprendizaje}</p>
                )}
              </div>

              {isCritical && (
                <div className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>Caso crítico: {compCount} competencias pendientes</span>
                </div>
              )}
            </article>
          )
        })}
      </div>

      {/* Vista escritorio (Tabla estructurada) */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left">
            <thead className="bg-slate-50/90 text-xs font-bold tracking-wide text-slate-600 uppercase">
              <tr>
                <th className="px-5 py-3.5">Aprendiz y Documento</th>
                <th className="px-5 py-3.5">Competencia / Evaluación Pendiente</th>
                <th className="w-40 px-5 py-3.5 text-right">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {visibleRows.map((row) => {
                const learnerKey = `${row.documento}::${row.nombre_aprendiz}`.toLowerCase()
                const compCount = learnerCompetencyCounts.get(learnerKey) ?? 1
                const isCritical = compCount > 3

                return (
                  <tr
                    key={row.id}
                    className={`transition-colors hover:bg-slate-50/80 ${
                      isCritical ? 'bg-rose-50/25' : 'bg-white'
                    }`}
                  >
                    <td className="px-5 py-3.5 align-top">
                      <div className="flex items-start gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-900">{row.nombre_aprendiz}</span>
                            {isCritical && (
                              <span
                                title={`Este aprendiz tiene ${compCount} competencias pendientes`}
                                className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-800"
                              >
                                <AlertTriangle className="h-3 w-3" />
                                Crítico ({compCount})
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 font-mono text-xs text-slate-500">
                            Doc: {row.documento}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3.5 align-top">
                      <p className="font-semibold text-slate-800">{row.competencia}</p>
                      {row.resultado_aprendizaje && (
                        <p className="mt-0.5 text-xs text-slate-500">{row.resultado_aprendizaje}</p>
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-right align-top whitespace-nowrap">
                      <StatusBadge />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {hasMore && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() =>
              setPagination({ rowsRef: rows, limit: visibleLimit + PAGE_STEP })
            }
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
          >
            Mostrar más resultados ({rows.length - visibleLimit} restantes)
          </button>
        </div>
      )}
    </div>
  )
}
