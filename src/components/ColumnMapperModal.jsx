import { useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Cloud, HardDrive, Loader2, TableProperties, X } from 'lucide-react'
import {
  buildTablePreviewFromMatrix,
  mapRowsToEvaluacionesWithStats,
} from '../utils/evaluationNormalizer'

function inferFichaFromFilename(fileName) {
  const match = String(fileName || '').match(/\b(\d{5,10})\b/)
  return match ? match[1] : ''
}

function getInitialSheet(parsedWorkbook) {
  if (!parsedWorkbook) return null
  return (
    parsedWorkbook.sheets.find((s) => s.name === parsedWorkbook.defaultSheetName) ??
    parsedWorkbook.sheets[0]
  )
}

function StatusChip({ status }) {
  if (status === 'POR EVALUAR') {
    return (
      <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800">
        POR EVALUAR
      </span>
    )
  }
  if (status === 'NO APROBADO') {
    return (
      <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
        NO APROBADO
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
      APROBADO
    </span>
  )
}

export function ColumnMapperModal({
  parsedWorkbook,
  isSupabaseConfigured,
  isSaving,
  onCancel,
  onConfirm,
}) {
  const initialSheet = getInitialSheet(parsedWorkbook)

  const [selectedSheetName, setSelectedSheetName] = useState(initialSheet?.name ?? '')
  const [headerRowIndex, setHeaderRowIndex] = useState(initialSheet?.headerRowIndex ?? 0)
  const [mapping, setMapping] = useState(
    initialSheet?.preview.mapping ?? {
      documento: null,
      nombre: null,
      apellidos: null,
      estadoAprendiz: null,
      competencia: null,
      resultado: null,
      estado: null,
    }
  )
  const [numeroFicha, setNumeroFicha] = useState(
    initialSheet?.metadata.numeroFicha || inferFichaFromFilename(parsedWorkbook?.fileName)
  )
  const [programa, setPrograma] = useState(initialSheet?.metadata.programa || '')
  const [saveToCloud, setSaveToCloud] = useState(isSupabaseConfigured)
  const [replaceExisting, setReplaceExisting] = useState(true)
  const [formError, setFormError] = useState('')

  const activeSheet = useMemo(() => {
    if (!parsedWorkbook) return null
    return (
      parsedWorkbook.sheets.find((s) => s.name === selectedSheetName) ?? parsedWorkbook.sheets[0]
    )
  }, [parsedWorkbook, selectedSheetName])

  const tablePreview = useMemo(() => {
    if (!activeSheet) return { columns: [], dataRows: [] }
    return buildTablePreviewFromMatrix(activeSheet.rawRows, headerRowIndex)
  }, [activeSheet, headerRowIndex])

  const {
    records: mappedRecords,
    excludedInactiveRows,
    excludedInactiveLearners,
  } = useMemo(() => {
    return mapRowsToEvaluacionesWithStats(tablePreview.dataRows, mapping)
  }, [tablePreview.dataRows, mapping])

  const summary = useMemo(() => {
    let porEvaluar = 0
    let aprobado = 0
    let noAprobado = 0
    for (const r of mappedRecords) {
      if (r.estado_evaluacion === 'POR EVALUAR') porEvaluar += 1
      else if (r.estado_evaluacion === 'APROBADO') aprobado += 1
      else noAprobado += 1
    }
    return {
      total: mappedRecords.length,
      porEvaluar,
      aprobado,
      noAprobado,
      excludedInactiveRows,
      excludedInactiveLearners,
    }
  }, [mappedRecords, excludedInactiveRows, excludedInactiveLearners])

  if (!parsedWorkbook || !activeSheet) return null

  const handleSheetChange = (sheetName) => {
    setSelectedSheetName(sheetName)
    const sheet = parsedWorkbook.sheets.find((s) => s.name === sheetName)
    if (sheet) {
      setHeaderRowIndex(sheet.headerRowIndex)
      setMapping(sheet.preview.mapping)
      if (!numeroFicha && sheet.metadata.numeroFicha) {
        setNumeroFicha(sheet.metadata.numeroFicha)
      }
      if (!programa && sheet.metadata.programa) {
        setPrograma(sheet.metadata.programa)
      }
    }
  }

  const handleHeaderRowChange = (newIdx) => {
    const clamped = Math.max(0, Math.min(newIdx, Math.max(0, activeSheet.rawRows.length - 1)))
    setHeaderRowIndex(clamped)
    const rebuilt = buildTablePreviewFromMatrix(activeSheet.rawRows, clamped)
    setMapping(rebuilt.mapping)
  }

  const updateFieldMapping = (field, rawValue) => {
    const val = rawValue === '' ? null : Number(rawValue)
    setMapping((prev) => ({ ...prev, [field]: val }))
    setFormError('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const cleanFicha = numeroFicha.trim()
    if (!cleanFicha) {
      setFormError('Ingresa el número de ficha antes de importar.')
      return
    }
    if (mapping.nombre === null || mapping.competencia === null) {
      setFormError('Debes mapear al menos las columnas de Nombre del Aprendiz y Competencia.')
      return
    }
    if (mappedRecords.length === 0) {
      setFormError('No se encontraron registros válidos con el mapeo actual. Verifica la fila de encabezados.')
      return
    }

    onConfirm({
      numeroFicha: cleanFicha,
      programa: programa.trim(),
      evaluaciones: mappedRecords,
      saveToCloud: isSupabaseConfigured && saveToCloud,
      replaceExisting,
    })
  }

  const renderSelect = (label, field, required = false, helper = '') => (
    <div>
      <label className="mb-1 block text-xs font-semibold text-slate-700">
        {label} {required && <span className="text-rose-600">*</span>}
      </label>
      <select
        value={mapping[field] === null || mapping[field] === undefined ? '' : String(mapping[field])}
        onChange={(e) => updateFieldMapping(field, e.target.value)}
        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden"
      >
        <option value="">{required ? 'Seleccionar columna...' : '— No aplica / Omitir —'}</option>
        {tablePreview.columns.map((col) => (
          <option key={col.index} value={col.index}>
            {col.label} (Col {col.index + 1})
          </option>
        ))}
      </select>
      {helper && <p className="mt-1 text-[11px] text-slate-500">{helper}</p>}
    </div>
  )

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="column-mapper-title"
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
              <TableProperties className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 id="column-mapper-title" className="truncate text-base font-bold text-slate-900">
                Configurar Importación y Mapeo de Columnas
              </h2>
              <p className="truncate text-xs text-slate-500">
                Archivo: <span className="font-medium text-slate-700">{parsedWorkbook.fileName}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            aria-label="Cancelar importación"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Contenido scrollable */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Datos de la Ficha */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ficha-number-input" className="mb-1 block text-xs font-semibold text-slate-700">
                Número de Ficha <span className="text-rose-600">*</span>
              </label>
              <input
                id="ficha-number-input"
                type="text"
                value={numeroFicha}
                onChange={(e) => {
                  setNumeroFicha(e.target.value)
                  setFormError('')
                }}
                placeholder="Ej. 2847520"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden"
              />
            </div>
            <div>
              <label htmlFor="programa-input" className="mb-1 block text-xs font-semibold text-slate-700">
                Programa de Formación
              </label>
              <input
                id="programa-input"
                type="text"
                value={programa}
                onChange={(e) => setPrograma(e.target.value)}
                placeholder="Ej. Análisis y Desarrollo de Software"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden"
              />
            </div>

            {parsedWorkbook.sheets.length > 1 && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Hoja del libro Excel
                </label>
                <select
                  value={activeSheet.name}
                  onChange={(e) => handleSheetChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {parsedWorkbook.sheets.map((sheet) => (
                    <option key={sheet.name} value={sheet.name}>
                      {sheet.name} ({sheet.rawRows.length} filas)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Fila de encabezados en el archivo
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, activeSheet.rawRows.length)}
                  value={headerRowIndex + 1}
                  onChange={(e) => handleHeaderRowChange((Number(e.target.value) || 1) - 1)}
                  className="w-24 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
                <span className="text-xs text-slate-500">
                  Ajusta si el reporte tiene filas informativas arriba
                </span>
              </div>
            </div>
          </div>

          {/* Mapeo de columnas */}
          <div>
            <h3 className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">
              Asignación de columnas
            </h3>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {renderSelect('Documento', 'documento', false, 'Cédula o tarjeta de identidad')}
              {renderSelect('Nombre del Aprendiz', 'nombre', true)}
              {renderSelect('Apellidos (opcional)', 'apellidos', false, 'Se combina con Nombre si vienen separados')}
              {renderSelect('Competencia / Evaluación', 'competencia', true)}
              {renderSelect('Resultado de Aprendizaje', 'resultado', false, 'Opcional para mayor detalle')}
              {renderSelect(
                'Juicio o Estado',
                'estado',
                false,
                'Si está vacío o sin columna, se marca POR EVALUAR'
              )}
              {renderSelect(
                'Estado del Aprendiz',
                'estadoAprendiz',
                false,
                'Excluye Retiro Voluntario / Cancelado'
              )}
            </div>
          </div>

          {/* Resumen de detección */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <span className="text-xs font-semibold text-slate-700">Vista previa detectada:</span>
            <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
              {summary.total} registros totales
            </span>
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
              {summary.porEvaluar} POR EVALUAR
            </span>
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              {summary.aprobado} Aprobados
            </span>
            {summary.noAprobado > 0 && (
              <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-800">
                {summary.noAprobado} No Aprobados
              </span>
            )}
            {summary.excludedInactiveRows > 0 && (
              <span className="rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700">
                {summary.excludedInactiveLearners} retirados/cancelados excluidos ({summary.excludedInactiveRows} reg.)
              </span>
            )}
          </div>

          {/* Tabla de vista previa (primeras 5 filas) */}
          {mappedRecords.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">Documento</th>
                      <th className="px-3 py-2.5 font-semibold">Aprendiz</th>
                      <th className="px-3 py-2.5 font-semibold">Competencia</th>
                      <th className="px-3 py-2.5 font-semibold">Estado Detectado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {mappedRecords.slice(0, 5).map((item, idx) => (
                      <tr key={`${item.documento}-${idx}`}>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-slate-600">
                          {item.documento}
                        </td>
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {item.nombre_aprendiz}
                        </td>
                        <td className="max-w-xs truncate px-3 py-2 text-slate-600">
                          {item.competencia}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2">
                          <StatusChip status={item.estado_evaluacion} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Opciones de guardado */}
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-start gap-2.5">
              {isSupabaseConfigured ? (
                <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              )}
              <div className="flex-1 space-y-2">
                {isSupabaseConfigured ? (
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800">
                    <input
                      type="checkbox"
                      checked={saveToCloud}
                      onChange={(e) => setSaveToCloud(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    Guardar historial de esta ficha en la nube (Supabase)
                  </label>
                ) : (
                  <p className="text-xs text-slate-600">
                    <strong className="font-semibold text-slate-800">Modo Local activo:</strong> los
                    datos se guardarán en tu navegador sin necesidad de credenciales.
                  </p>
                )}

                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={replaceExisting}
                    onChange={(e) => setReplaceExisting(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  Reemplazar evaluaciones previas si esta ficha ya existe (evita duplicados)
                </label>
              </div>
            </div>
          </div>

          {formError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Detectar Pendientes ({summary.porEvaluar})
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
