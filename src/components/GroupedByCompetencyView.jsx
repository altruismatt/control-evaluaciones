import { useState } from 'react'
import { AlertTriangle, BookOpen, ChevronDown, ChevronRight, Clock } from 'lucide-react'

export function GroupedByCompetencyView({ groups, globalLearnerCompetencyCounts }) {
  const [expandedNames, setExpandedNames] = useState(() => new Set())

  const toggleName = (name) => {
    setExpandedNames((prev) => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }

  const expandAll = () => {
    setExpandedNames(new Set(groups.map((g) => g.competencia)))
  }

  const collapseAll = () => {
    setExpandedNames(new Set())
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1 text-xs text-slate-500">
        <span>
          <strong className="tabular-nums text-slate-800">{groups.length}</strong>{' '}
          {groups.length === 1
            ? 'competencia con atrasos pendientes'
            : 'competencias con atrasos pendientes'}
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={expandAll}
            className="font-semibold text-indigo-600 hover:underline"
          >
            Expandir todas
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="font-semibold text-slate-600 hover:underline"
          >
            Colapsar todas
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {groups.map((group) => {
          const isExpanded = expandedNames.has(group.competencia)

          return (
            <article
              key={group.competencia}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <button
                type="button"
                onClick={() => toggleName(group.competencia)}
                aria-expanded={isExpanded}
                className="flex w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-slate-50/80 sm:px-5"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold leading-snug text-slate-900 sm:text-base">
                      {group.competencia}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {group.learnerCount}{' '}
                      {group.learnerCount === 1
                        ? 'aprendiz por evaluar'
                        : 'aprendices por evaluar'}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="tabular-nums rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-800">
                    {group.items.length}{' '}
                    {group.items.length === 1 ? 'evaluación' : 'evaluaciones'}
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
                    {group.items.map((item) => {
                      const learnerKey = `${item.documento}::${item.nombre_aprendiz}`.toLowerCase()
                      const totalComp = globalLearnerCompetencyCounts.get(learnerKey) ?? 1
                      const isCritical = totalComp > 3

                      return (
                        <li
                          key={item.id}
                          className="flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-slate-900">
                                {item.nombre_aprendiz}
                              </span>
                              {isCritical && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-800">
                                  <AlertTriangle className="h-3 w-3" />
                                  Crítico ({totalComp} comp.)
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 font-mono text-xs text-slate-500">
                              Doc: {item.documento}
                            </p>
                            {item.resultado_aprendizaje && (
                              <p className="mt-1 text-xs text-slate-600">
                                {item.resultado_aprendizaje}
                              </p>
                            )}
                          </div>
                          <span className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full border border-rose-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-rose-800">
                            <Clock className="h-3 w-3 text-amber-600" />
                            Por Evaluar
                          </span>
                        </li>
                      )
                    })}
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
