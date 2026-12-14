import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  Loader2,
  Search,
  X,
  XCircle,
} from 'lucide-react'
import { consultarEvaluacionesAprendiz } from '../services/authService'

function EstadoEvaluacionPill({ estado }) {
  if (estado === 'POR EVALUAR') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-rose-800">
        <Clock className="h-3.5 w-3.5 text-amber-600" />
        Por Evaluar
      </span>
    )
  }
  if (estado === 'NO APROBADO') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
        <XCircle className="h-3.5 w-3.5" />
        No Aprobado
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
      <CheckCircle2 className="h-3.5 w-3.5" />
      Aprobado
    </span>
  )
}

export function AprendizPortalView({
  isSupabaseReady,
  initialDocumento = '',
  userEmail = '',
  notify,
}) {
  const [documento, setDocumento] = useState(() =>
    String(initialDocumento ?? '').replace(/\D/g, '')
  )
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [lastSearchedDoc, setLastSearchedDoc] = useState('')

  const runLookup = useCallback(
    async (docToSearch) => {
      if (!isSupabaseReady) {
        notify({
          type: 'warning',
          title: 'Base de datos no conectada',
          description: 'El administrador debe configurar primero la conexión con Supabase.',
        })
        return
      }

      const cleanDoc = String(docToSearch ?? '').replace(/\D/g, '')
      if (cleanDoc.length < 6 || cleanDoc.length > 12) {
        notify({
          type: 'warning',
          title: 'Documento inválido',
          description: 'Ingresa un número de documento válido de 6 a 12 dígitos.',
        })
        return
      }

      setLoading(true)
      try {
        const data = await consultarEvaluacionesAprendiz(cleanDoc)
        setResult(data)
        setLastSearchedDoc(cleanDoc)
      } catch (err) {
        notify({
          type: 'error',
          title: 'No se pudo consultar',
          description: err.message,
        })
      } finally {
        setLoading(false)
      }
    },
    [isSupabaseReady, notify]
  )

  useEffect(() => {
    const cleanInit = String(initialDocumento ?? '').replace(/\D/g, '')
    if (!isSupabaseReady || cleanInit.length < 6) return undefined
    const timer = setTimeout(() => {
      runLookup(cleanInit)
    }, 0)
    return () => clearTimeout(timer)
  }, [initialDocumento, isSupabaseReady, runLookup])

  const handleConsultar = async (e) => {
    e.preventDefault()
    await runLookup(documento)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-950 sm:text-xl">
              Consulta de Evaluaciones del Aprendiz
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              {userEmail
                ? `Sesión activa (${userEmail}) · Consulta tus juicios evaluativos sin permisos de edición.`
                : 'Consulta tus competencias pendientes y aprobadas ingresando tu número de documento.'}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
            <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
            Solo lectura
          </span>
        </div>

        <form onSubmit={handleConsultar} className="space-y-3">
          <div>
            <label
              htmlFor="aprendiz-doc-input"
              className="mb-1 block text-xs font-semibold tracking-wider text-slate-500 uppercase"
            >
              Número de Documento
            </label>
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400"
                strokeWidth={1.75}
              />
              <input
                id="aprendiz-doc-input"
                type="text"
                inputMode="numeric"
                value={documento}
                onChange={(e) => setDocumento(e.target.value.replace(/\D/g, ''))}
                placeholder="Ej. 1002345678"
                className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white py-2 pr-10 pl-10 font-mono text-base font-semibold text-slate-950 outline-hidden transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
              />
              {documento && (
                <button
                  type="button"
                  onClick={() => {
                    setDocumento('')
                    setResult(null)
                  }}
                  aria-label="Limpiar documento"
                  className="absolute right-2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Consultando...
              </>
            ) : (
              <>
                <ClipboardCheck className="h-4 w-4" strokeWidth={1.75} />
                Consultar evaluaciones
              </>
            )}
          </button>
        </form>
      </section>

      {result && !result.encontrado && (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-900">
            No encontramos evaluaciones para el documento{' '}
            <span className="font-mono">{lastSearchedDoc}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Verifica que el número esté bien escrito o confirma con tu instructor si ya cargó tu
            ficha.
          </p>
        </section>
      )}

      {result && result.encontrado && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Aprendiz encontrado
            </p>
            <h3 className="mt-1 text-lg font-bold text-slate-950">{result.nombre_aprendiz}</h3>
            <p className="font-mono text-xs text-slate-500">Documento: {result.documento}</p>
          </section>

          {(result.fichas ?? []).map((ficha) => {
            const pendientes = Number(ficha.por_evaluar || 0)
            const isCritical = pendientes > 3

            return (
              <section
                key={ficha.ficha_id}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
              >
                <div className="flex flex-col gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-950 sm:text-base">
                      Ficha {ficha.numero_ficha}
                      {ficha.programa ? ` — ${ficha.programa}` : ''}
                    </h4>
                    <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-900">
                        {ficha.por_evaluar} Por Evaluar
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                        {ficha.aprobado} Aprobadas
                      </span>
                      {Number(ficha.no_aprobado) > 0 && (
                        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-semibold text-rose-800">
                          {ficha.no_aprobado} No Aprobadas
                        </span>
                      )}
                    </div>
                  </div>

                  {isCritical && (
                    <span className="inline-flex w-fit items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-800">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Atención: {pendientes} pendientes
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {/* Sección 1: Resultados Evaluados */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                    <h5 className="mb-2 text-xs font-bold tracking-wide text-slate-700 uppercase">
                      Resultados Evaluados ({Number(ficha.aprobado || 0) + Number(ficha.no_aprobado || 0)})
                    </h5>
                    {(ficha.evaluaciones ?? []).filter((e) => e.estado_evaluacion !== 'POR EVALUAR')
                      .length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-500">
                        Sin resultados evaluados aún.
                      </p>
                    ) : (
                      <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
                        {(ficha.evaluaciones ?? [])
                          .filter((e) => e.estado_evaluacion !== 'POR EVALUAR')
                          .map((ev) => (
                            <li
                              key={ev.id}
                              className="flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 sm:text-sm">
                                  {ev.competencia}
                                </p>
                                {ev.resultado_aprendizaje && (
                                  <p className="mt-0.5 text-xs text-slate-500">
                                    {ev.resultado_aprendizaje}
                                  </p>
                                )}
                              </div>
                              <div className="shrink-0">
                                <EstadoEvaluacionPill estado={ev.estado_evaluacion} />
                              </div>
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>

                  {/* Sección 2: Aún No Evaluados */}
                  <div className="rounded-xl border border-amber-200 bg-amber-50/30 p-3">
                    <h5 className="mb-2 text-xs font-bold tracking-wide text-amber-900 uppercase">
                      Aún No Evaluados ({Number(ficha.por_evaluar || 0)})
                    </h5>
                    {(ficha.evaluaciones ?? []).filter((e) => e.estado_evaluacion === 'POR EVALUAR')
                      .length === 0 ? (
                      <p className="py-4 text-center text-xs font-semibold text-emerald-700">
                        Sin evaluaciones pendientes.
                      </p>
                    ) : (
                      <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
                        {(ficha.evaluaciones ?? [])
                          .filter((e) => e.estado_evaluacion === 'POR EVALUAR')
                          .map((ev) => (
                            <li
                              key={ev.id}
                              className="flex flex-col gap-2 rounded-xl border border-amber-200/80 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 sm:text-sm">
                                  {ev.competencia}
                                </p>
                                {ev.resultado_aprendizaje && (
                                  <p className="mt-0.5 text-xs text-slate-500">
                                    {ev.resultado_aprendizaje}
                                  </p>
                                )}
                              </div>
                              <div className="shrink-0">
                                <EstadoEvaluacionPill estado={ev.estado_evaluacion} />
                              </div>
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
