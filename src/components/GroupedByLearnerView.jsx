import { useState } from 'react'
import { AlertTriangle, ChevronDown, ChevronRight, Clock, User } from 'lucide-react'

export function GroupedByLearnerView({ groups, globalLearnerCompetencyCounts }) {
  const [expandedKeys, setExpandedKeys] = useState(() => new Set())

  const toggleKey = (key) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const expandAll = () => {
    setExpandedKeys(new Set(groups.map((g) => g.key)))
  }

  const collapseAll = () => {
    setExpandedKeys(new Set())
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1 text-xs text-slate-500">
        <span>
          <strong className="tabular-nums text-slate-800">{groups.length}</strong>{' '}
          {groups.length === 1 ? 'aprendiz con evaluaciones pendientes' : 'aprendices con evaluaciones pendientes'}
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={expandAll}
            className="font-semibold text-indigo-600 hover:underline"
          >
            Expandir todos
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="font-semibold text-slate-600 hover:underline"
          >
            Colapsar todos
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {groups.map((group) => {
          const isExpanded = expandedKeys.has(group.key)
          const totalCompetenciesForLearner =
            globalLearnerCompetencyCounts.get(group.key) ?? group.competencyCount
          const isCritical = totalCompetenciesForLearner > 3

          return (
            <article
              key={group.key}
              className={`overflow-hidden rounded-2xl border bg-white shadow-xs transition-colors ${
                isCritical ? 'border-rose-200 ring-1 ring-rose-100' : 'border-slate-200'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleKey(group.key)}
                aria-expanded={isExpanded}
                className="flex w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-slate-50/80 sm:px-5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isCritical ? 'bg-rose-100 text-rose-700' : 'bg-indigo-50 text-indigo-600'
                    }`}
                  >
                    <User className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                        {group.nombre_aprendiz}
                      </h3>
                      {isCritical && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800">
                          <AlertTriangle className="h-3 w-3" />
                          Crítico ({totalCompetenciesForLearner} comp.)
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-slate-500">
                      Doc: {group.documento}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <span
                    className={`tabular-nums rounded-full px-2.5 py-1 text-xs font-bold ${
                      isCritical
                        ? 'bg-rose-600 text-white'
                        : 'border border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    {group.items.length}{' '}
                    {group.items.length === 1 ? 'pendiente' : 'pendientes'}
                  </span>
                  {isExpanded ? (
                    <ChevronDown className="h-5 w-5 text-slate-400" />
                  ) : (
                    <ChevronRight className="h-5 w-5 text-slate-400" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-5">
                  <ul className="space-y-2">
                    {group.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800">{item.competencia}</p>
                          {item.resultado_aprendizaje && (
                            <p className="mt-0.5 text-xs text-slate-500">
                              {item.resultado_aprendizaje}
                            </p>
                          )}
                        </div>
                        <span className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full border border-rose-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-rose-800">
                          <Clock className="h-3 w-3 text-amber-600" />
                          Por Evaluar
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}
