import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search, User, X } from 'lucide-react'
import { normalizeText } from '../utils/evaluationNormalizer'

export function AprendizSelectorMenu({
  learners,
  selectedLearnerKey,
  onSelectLearner,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const containerRef = useRef(null)

  const selectedLearner = useMemo(
    () => learners.find((l) => l.key === selectedLearnerKey) ?? null,
    [learners, selectedLearnerKey]
  )

  const filteredLearners = useMemo(() => {
    const q = normalizeText(query)
    if (!q) return learners
    return learners.filter(
      (l) =>
        normalizeText(l.nombre_aprendiz).includes(q) ||
        normalizeText(l.documento).includes(q)
    )
  }, [learners, query])

  useEffect(() => {
    if (!isOpen) return undefined
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [isOpen])

  return (
    <div ref={containerRef} className="relative min-w-0">
      <label className="mb-1 block text-xs font-semibold text-slate-600">
        Buscar / Seleccionar aprendiz de la ficha ({learners.length})
      </label>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          disabled={learners.length === 0}
          aria-expanded={isOpen}
          className={`flex min-h-[42px] w-full min-w-0 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors disabled:opacity-60 ${
            selectedLearner
              ? 'border-indigo-300 bg-indigo-50/70 font-semibold text-indigo-950'
              : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-400'
          }`}
        >
          <span className="flex min-w-0 items-center gap-2">
            <User className="h-4 w-4 shrink-0 text-indigo-600" />
            <span className="truncate">
              {selectedLearner
                ? `${selectedLearner.nombre_aprendiz} (${selectedLearner.documento})`
                : 'Desplegar listado de aprendices para ver su detalle...'}
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {selectedLearner && (
          <button
            type="button"
            onClick={() => {
              onSelectLearner('')
              setIsOpen(false)
            }}
            title="Volver a ver toda la ficha"
            className="inline-flex h-[42px] shrink-0 items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">Ver todos</span>
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute right-0 left-0 z-30 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filtrar aprendiz por nombre o documento..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-8 pl-9 text-xs text-slate-900 outline-hidden focus:border-indigo-500 focus:bg-white"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto p-1.5">
            {filteredLearners.length === 0 ? (
              <li className="px-3 py-6 text-center text-xs text-slate-500">
                No hay aprendices que coincidan con &ldquo;{query}&rdquo;.
              </li>
            ) : (
              filteredLearners.map((learner) => {
                const isSelected = learner.key === selectedLearnerKey
                return (
                  <li key={learner.key}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectLearner(learner.key)
                        setIsOpen(false)
                        setQuery('')
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors ${
                        isSelected ? 'bg-indigo-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          {isSelected && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                          )}
                          <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                            {learner.nombre_aprendiz}
                          </p>
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                          Doc: {learner.documento}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-semibold">
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800">
                          {learner.aprobados + learner.noAprobados} eval.
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 ${
                            learner.porEvaluar > 0
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {learner.porEvaluar} pend.
                        </span>
                      </div>
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
