import * as XLSX from 'xlsx'

function downloadCsvWorksheet(worksheet, fileName) {
  const csvContent = XLSX.utils.sheet_to_csv(worksheet)
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  return fileName
}

function mapEvaluationToExportRow(ficha, row, includeSection = false) {
  const base = {
    Ficha: ficha?.numero_ficha || 'SinFicha',
    Programa: ficha?.programa || '',
    Documento: row.documento,
    'Nombre del Aprendiz': row.nombre_aprendiz,
    'Competencia / Evaluación': row.competencia,
    'Resultado de Aprendizaje': row.resultado_aprendizaje || '',
    Estado: row.estado_evaluacion,
  }
  if (!includeSection) return base
  return {
    ...base,
    Sección:
      row.estado_evaluacion === 'POR EVALUAR' ? 'Aún No Evaluado' : 'Evaluado',
  }
}

const DETAIL_COL_WIDTHS = [
  { wch: 14 },
  { wch: 36 },
  { wch: 16 },
  { wch: 32 },
  { wch: 44 },
  { wch: 40 },
  { wch: 16 },
]

/**
 * Agrupa las evaluaciones pendientes por aprendiz para la hoja de resumen y alertas.
 */
export function buildLearnerSummaryRows(pendingRows) {
  const byLearner = new Map()

  for (const row of pendingRows) {
    const key = `${row.documento}::${row.nombre_aprendiz}`.toLowerCase()
    let entry = byLearner.get(key)
    if (!entry) {
      entry = {
        documento: row.documento,
        nombre_aprendiz: row.nombre_aprendiz,
        competencias: new Set(),
        totalPendientes: 0,
      }
      byLearner.set(key, entry)
    }
    entry.competencias.add(row.competencia)
    entry.totalPendientes += 1
  }

  return Array.from(byLearner.values())
    .map((item) => ({
      Documento: item.documento,
      'Nombre del Aprendiz': item.nombre_aprendiz,
      'Competencias Pendientes': item.competencias.size,
      'Evaluaciones por Calificar': item.totalPendientes,
      'Nivel de Alerta': item.competencias.size > 3 ? 'CRÍTICO (>3)' : 'PENDIENTE',
    }))
    .sort((a, b) => b['Competencias Pendientes'] - a['Competencias Pendientes'])
}

export function buildGeneralLearnerSummaryRows(allRows) {
  const byLearner = new Map()

  for (const row of allRows) {
    const key = `${row.documento}::${row.nombre_aprendiz}`.toLowerCase()
    let entry = byLearner.get(key)
    if (!entry) {
      entry = {
        documento: row.documento,
        nombre_aprendiz: row.nombre_aprendiz,
        aprobados: 0,
        noAprobados: 0,
        porEvaluar: 0,
        pendingComps: new Set(),
      }
      byLearner.set(key, entry)
    }
    if (row.estado_evaluacion === 'APROBADO') entry.aprobados += 1
    else if (row.estado_evaluacion === 'NO APROBADO') entry.noAprobados += 1
    else {
      entry.porEvaluar += 1
      entry.pendingComps.add(row.competencia)
    }
  }

  return Array.from(byLearner.values())
    .map((item) => ({
      Documento: item.documento,
      'Nombre del Aprendiz': item.nombre_aprendiz,
      Aprobados: item.aprobados,
      Desaprobados: item.noAprobados,
      'Por Evaluar': item.porEvaluar,
      Total: item.aprobados + item.noAprobados + item.porEvaluar,
      'Nivel de Alerta':
        item.pendingComps.size > 3
          ? 'CRÍTICO (>3)'
          : item.porEvaluar > 0
            ? 'PENDIENTE'
            : 'AL DÍA',
    }))
    .sort((a, b) => b['Por Evaluar'] - a['Por Evaluar'])
}

export function exportPendingReport({ ficha, pendingRows, format = 'xlsx' }) {
  if (!pendingRows || pendingRows.length === 0) {
    throw new Error('No hay evaluaciones pendientes para exportar con los filtros actuales.')
  }

  const numeroFicha = ficha?.numero_ficha || 'SinFicha'
  const dateTag = new Date().toISOString().slice(0, 10)
  const safeFicha = String(numeroFicha).replace(/[^a-zA-Z0-9_-]/g, '_')

  const detailRows = pendingRows.map((row) => mapEvaluationToExportRow(ficha, row))
  const worksheet = XLSX.utils.json_to_sheet(detailRows)

  if (format === 'csv') {
    return downloadCsvWorksheet(worksheet, `pendientes_ficha_${safeFicha}_${dateTag}.csv`)
  }

  worksheet['!cols'] = DETAIL_COL_WIDTHS
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Pendientes')

  const summaryRows = buildLearnerSummaryRows(pendingRows)
  const summarySheet = XLSX.utils.json_to_sheet(summaryRows)
  summarySheet['!cols'] = [
    { wch: 16 },
    { wch: 32 },
    { wch: 24 },
    { wch: 26 },
    { wch: 16 },
  ]
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Resumen por Aprendiz')

  const fileName = `pendientes_ficha_${safeFicha}_${dateTag}.xlsx`
  XLSX.writeFile(workbook, fileName)
  return fileName
}

export function exportGeneralFichaReport({ ficha, evaluaciones, format = 'xlsx' }) {
  if (!evaluaciones || evaluaciones.length === 0) {
    throw new Error('No hay registros en la ficha para generar el reporte general.')
  }

  const numeroFicha = ficha?.numero_ficha || 'SinFicha'
  const dateTag = new Date().toISOString().slice(0, 10)
  const safeFicha = String(numeroFicha).replace(/[^a-zA-Z0-9_-]/g, '_')

  const allDetailRows = evaluaciones.map((row) => mapEvaluationToExportRow(ficha, row, true))
  const generalSheet = XLSX.utils.json_to_sheet(allDetailRows)

  if (format === 'csv') {
    return downloadCsvWorksheet(generalSheet, `reporte_general_ficha_${safeFicha}_${dateTag}.csv`)
  }

  generalSheet['!cols'] = [...DETAIL_COL_WIDTHS, { wch: 18 }]
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, generalSheet, 'General Ficha')

  const pendingRows = evaluaciones.filter((r) => r.estado_evaluacion === 'POR EVALUAR')
  if (pendingRows.length > 0) {
    const pendingSheet = XLSX.utils.json_to_sheet(
      pendingRows.map((row) => mapEvaluationToExportRow(ficha, row))
    )
    pendingSheet['!cols'] = DETAIL_COL_WIDTHS
    XLSX.utils.book_append_sheet(workbook, pendingSheet, 'Solo Pendientes')
  }

  const summaryRows = buildGeneralLearnerSummaryRows(evaluaciones)
  const summarySheet = XLSX.utils.json_to_sheet(summaryRows)
  summarySheet['!cols'] = [
    { wch: 16 },
    { wch: 32 },
    { wch: 12 },
    { wch: 14 },
    { wch: 13 },
    { wch: 10 },
    { wch: 16 },
  ]
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Resumen por Aprendiz')

  const fileName = `reporte_general_ficha_${safeFicha}_${dateTag}.xlsx`
  XLSX.writeFile(workbook, fileName)
  return fileName
}

export function exportIndividualLearnerReport({ ficha, learner, format = 'xlsx' }) {
  if (!learner || !learner.rows || learner.rows.length === 0) {
    throw new Error('No hay evaluaciones para exportar para este aprendiz.')
  }

  const numeroFicha = ficha?.numero_ficha || 'SinFicha'
  const dateTag = new Date().toISOString().slice(0, 10)
  const safeDoc = String(learner.documento || 'aprendiz').replace(/[^a-zA-Z0-9_-]/g, '_')
  const safeFicha = String(numeroFicha).replace(/[^a-zA-Z0-9_-]/g, '_')

  const evaluatedRows = learner.rows.filter((r) => r.estado_evaluacion !== 'POR EVALUAR')
  const pendingRows = learner.rows.filter((r) => r.estado_evaluacion === 'POR EVALUAR')

  if (format === 'csv') {
    const csvRows = [
      ...pendingRows.map((row) => mapEvaluationToExportRow(ficha, row, true)),
      ...evaluatedRows.map((row) => mapEvaluationToExportRow(ficha, row, true)),
    ]
    const csvSheet = XLSX.utils.json_to_sheet(csvRows)
    return downloadCsvWorksheet(
      csvSheet,
      `reporte_aprendiz_${safeDoc}_ficha_${safeFicha}_${dateTag}.csv`
    )
  }

  const workbook = XLSX.utils.book_new()

  const summarySheet = XLSX.utils.json_to_sheet([
    {
      Ficha: numeroFicha,
      Programa: ficha?.programa || '',
      Documento: learner.documento,
      'Nombre del Aprendiz': learner.nombre_aprendiz,
      Aprobados: learner.aprobados,
      Desaprobados: learner.noAprobados,
      'Aún No Evaluados': learner.porEvaluar,
      Total: learner.rows.length,
    },
  ])
  summarySheet['!cols'] = [
    { wch: 14 },
    { wch: 32 },
    { wch: 16 },
    { wch: 32 },
    { wch: 12 },
    { wch: 14 },
    { wch: 18 },
    { wch: 10 },
  ]
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Resumen Aprendiz')

  const pendingSheet = XLSX.utils.json_to_sheet(
    pendingRows.map((row) => mapEvaluationToExportRow(ficha, row))
  )
  pendingSheet['!cols'] = DETAIL_COL_WIDTHS
  XLSX.utils.book_append_sheet(workbook, pendingSheet, 'Aun No Evaluados')

  const evaluatedSheet = XLSX.utils.json_to_sheet(
    evaluatedRows.map((row) => mapEvaluationToExportRow(ficha, row))
  )
  evaluatedSheet['!cols'] = DETAIL_COL_WIDTHS
  XLSX.utils.book_append_sheet(workbook, evaluatedSheet, 'Evaluados')

  const fileName = `reporte_aprendiz_${safeDoc}_ficha_${safeFicha}_${dateTag}.xlsx`
  XLSX.writeFile(workbook, fileName)
  return fileName
}
