/**
 * Normaliza texto para comparación insensible a mayúsculas, tildes y espacios múltiples.
 */
export function normalizeText(value) {
  if (value == null) return ''
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export function cleanCellValue(value) {
  if (value == null) return ''
  if (value instanceof Date) {
    return value.toISOString().split('T')[0]
  }
  return String(value).replace(/\s+/g, ' ').trim()
}

/**
 * Clasifica el estado de evaluación según reglas de detección automática.
 * Identifica 'POR EVALUAR', vacío, 'PENDIENTE', 'SIN EVALUAR' y variantes como 'POR EVALUAR'.
 * Retorna uno de: 'POR EVALUAR' | 'APROBADO' | 'NO APROBADO'.
 */
export function normalizeEvaluationStatus(rawValue) {
  const cleaned = cleanCellValue(rawValue)
  if (!cleaned) return 'POR EVALUAR'

  const norm = normalizeText(cleaned).toUpperCase()

  if (
    norm === '' ||
    norm === '-' ||
    norm === '--' ||
    norm === 'N/A' ||
    norm === 'NA' ||
    norm === 'NULL' ||
    norm === 'NONE' ||
    norm === 'SIN DATO'
  ) {
    return 'POR EVALUAR'
  }

  const pendingTokens = [
    'POR EVALUAR',
    'PENDIENTE',
    'SIN EVALUAR',
    'POR CALIFICAR',
    'SIN CALIFICAR',
    'NO EVALUADO',
    'NO EVALUADA',
    'FALTA',
    'EN PROCESO',
    'PEND',
  ]

  if (
    pendingTokens.some(
      (token) => norm === token || norm.includes(token)
    )
  ) {
    return 'POR EVALUAR'
  }

  if (
    norm === 'NO APROBADO' ||
    norm === 'NO APROBADA' ||
    norm === 'NO_APROBADO' ||
    norm === 'REPROBADO' ||
    norm === 'REPROBADA' ||
    norm === 'DESAPROBADO' ||
    norm.includes('NO APROB') ||
    norm.includes('REPROB')
  ) {
    return 'NO APROBADO'
  }

  if (
    norm === 'APROBADO' ||
    norm === 'APROBADA' ||
    norm === 'EVALUADO' ||
    norm === 'EVALUADA' ||
    norm === 'CALIFICADO' ||
    norm === 'CUMPLE' ||
    norm.includes('APROB')
  ) {
    return 'APROBADO'
  }

  // Si el estado no coincide con aprobado/no aprobado, se marca como pendiente para no ocultar posibles faltantes.
  return 'POR EVALUAR'
}

export function isPendingStatus(status) {
  return normalizeEvaluationStatus(status) === 'POR EVALUAR'
}

/**
 * Detecta si el estado académico del aprendiz corresponde a retirado o cancelado.
 */
export function isInactiveLearnerStatus(rawStatus) {
  const norm = normalizeText(cleanCellValue(rawStatus)).toUpperCase()
  if (!norm) return false
  const inactiveTokens = [
    'CANCELADO',
    'CANCELADA',
    'RETIRO VOLUNTARIO',
    'RETIRADO',
    'RETIRADA',
    'RETIRO',
    'DESERTADO',
    'DESERTADA',
    'TRASLADADO',
    'TRASLADADA',
  ]
  return inactiveTokens.some((token) => norm === token || norm.includes(token))
}

const HEADER_RULES = {
  documento: [
    { pattern: /^(numero|nro|no\.?|num)?\s*(de\s*)?(documento|identificacion|doc\.?)$/, score: 12 },
    { pattern: /documento|identificacion|cedula|cc\b|ti\b|dni|id aprendiz/, score: 9 },
  ],
  nombre: [
    { pattern: /^nombre(\s+del)?\s*(aprendiz|estudiante|completo)$/, score: 12 },
    { pattern: /^nombres?$/, score: 10 },
    { pattern: /aprendiz|estudiante|nombre/, score: 7 },
  ],
  apellidos: [
    { pattern: /^apellidos?$/, score: 12 },
    { pattern: /apellido/, score: 8 },
  ],
  estadoAprendiz: [
    { pattern: /^estado(\s+del?)?\s*(aprendiz|formacion|matricula)$/, score: 13 },
    { pattern: /^estado$/, score: 8 },
  ],
  competencia: [
    { pattern: /^competencia(\s*\/\s*evaluacion)?$/, score: 12 },
    { pattern: /competencia|modulo|asignatura|materia|norma/, score: 9 },
    { pattern: /evaluacion|actividad/, score: 5 },
  ],
  resultado: [
    { pattern: /^resultado(\s+de\s+aprendizaje)?$/, score: 12 },
    { pattern: /resultado|rap\b|r\.a\.|criterio/, score: 8 },
  ],
  estado: [
    { pattern: /^juicio(\s+de)?\s*(evaluacion|evaluativo)?$/, score: 14 },
    { pattern: /^estado(\s+de)?\s*(evaluacion|juicio)$/, score: 12 },
    { pattern: /juicio|calificacion|concepto/, score: 10 },
    { pattern: /^estado$/, score: 5 },
  ],
}

function scoreHeaderForField(headerText, field) {
  const norm = normalizeText(headerText)
  if (!norm) return 0
  const rules = HEADER_RULES[field] ?? []
  let best = 0
  for (const rule of rules) {
    if (rule.pattern.test(norm)) {
      best = Math.max(best, rule.score)
    }
  }
  return best
}

function scoreColumnValuesForEstado(rows, colIdx) {
  let matches = 0
  const sampleLimit = Math.min(rows.length, 40)
  for (let i = 0; i < sampleLimit; i += 1) {
    const val = normalizeText(rows[i]?.[colIdx])
    if (!val) continue
    if (
      val.includes('por evaluar') ||
      val.includes('aprobado') ||
      val.includes('no aprobado') ||
      val === 'pendiente' ||
      val === 'sin evaluar'
    ) {
      matches += 1
    }
  }
  return matches > 0 ? Math.min(matches * 3, 18) : 0
}

function scoreColumnValuesForEstadoAprendiz(rows, colIdx) {
  let matches = 0
  const sampleLimit = Math.min(rows.length, 40)
  for (let i = 0; i < sampleLimit; i += 1) {
    const val = normalizeText(rows[i]?.[colIdx])
    if (!val) continue
    if (
      val.includes('en formacion') ||
      val.includes('cancelado') ||
      val.includes('retiro') ||
      val.includes('retirado') ||
      val.includes('aplazado') ||
      val.includes('trasladado')
    ) {
      matches += 1
    }
  }
  return matches > 0 ? Math.min(matches * 4, 20) : 0
}

/**
 * Extrae número de ficha y programa si aparecen en filas de encabezado del reporte (ej. formato SENA).
 */
export function extractFileMetadata(rawRows, maxScanRows = 25) {
  let numeroFicha = ''
  let programa = ''

  const limit = Math.min(rawRows.length, maxScanRows)
  for (let r = 0; r < limit; r += 1) {
    const row = rawRows[r] ?? []
    for (let c = 0; c < row.length; c += 1) {
      const cell = cleanCellValue(row[c])
      if (!cell) continue
      const norm = normalizeText(cell)

      if (!numeroFicha && norm.includes('ficha')) {
        const inlineMatch = cell.match(/\b(\d{5,10})\b/)
        if (inlineMatch) {
          numeroFicha = inlineMatch[1]
        } else {
          const nextNonEmpty = row
            .slice(c + 1)
            .map(cleanCellValue)
            .find(Boolean)
          const nextMatch = nextNonEmpty?.match(/\b(\d{5,10})\b/)
          if (nextMatch) {
            numeroFicha = nextMatch[1]
          }
        }
      }

      if (!programa && (norm.includes('programa') || norm.includes('denominacion'))) {
        const splitMatch = cell.split(/[:\-–]/)
        if (splitMatch.length > 1 && splitMatch.slice(1).join(':').trim().length > 3) {
          programa = splitMatch.slice(1).join(':').trim()
        } else {
          const nextNonEmpty = row
            .slice(c + 1)
            .map(cleanCellValue)
            .find(Boolean)
          if (nextNonEmpty && !normalizeText(nextNonEmpty).includes('ficha')) {
            programa = nextNonEmpty
          }
        }
      }
    }
  }

  return { numeroFicha, programa }
}

/**
 * Detecta la fila más probable de encabezados dentro de una matriz 2D.
 */
export function detectHeaderRowIndex(rawRows) {
  const limit = Math.min(rawRows.length, 30)
  let bestIdx = 0
  let bestScore = -1

  for (let r = 0; r < limit; r += 1) {
    const row = rawRows[r] ?? []
    const nonEmptyCells = row.map(cleanCellValue).filter(Boolean)
    if (nonEmptyCells.length < 2) continue

    let rowScore = 0
    const matchedFields = new Set()

    for (const cell of nonEmptyCells) {
      for (const field of Object.keys(HEADER_RULES)) {
        const fieldScore = scoreHeaderForField(cell, field)
        if (fieldScore > 0) {
          rowScore += fieldScore
          matchedFields.add(field)
        }
      }
    }

    // Premiar filas donde coinciden varios campos distintos
    rowScore += matchedFields.size * 5

    if (rowScore > bestScore) {
      bestScore = rowScore
      bestIdx = r
    }
  }

  if (bestScore >= 12) {
    return bestIdx
  }

  // Fallback: primera fila con al menos 3 celdas no vacías
  for (let r = 0; r < limit; r += 1) {
    const nonEmptyCount = (rawRows[r] ?? []).map(cleanCellValue).filter(Boolean).length
    if (nonEmptyCount >= 3) return r
  }

  return 0
}

/**
 * Construye encabezados limpios y sugiere el mapeo automático por índice de columna.
 */
export function buildTablePreviewFromMatrix(rawRows, headerRowIndex) {
  const safeHeaderIdx = Math.max(0, Math.min(headerRowIndex, Math.max(0, rawRows.length - 1)))
  const rawHeaderRow = rawRows[safeHeaderIdx] ?? []
  const dataRows = rawRows
    .slice(safeHeaderIdx + 1)
    .filter((row) => Array.isArray(row) && row.some((cell) => cleanCellValue(cell) !== ''))

  const maxCols = Math.max(
    rawHeaderRow.length,
    ...dataRows.slice(0, 50).map((r) => r.length),
    0
  )

  const columns = []
  for (let c = 0; c < maxCols; c += 1) {
    const label = cleanCellValue(rawHeaderRow[c])
    const hasData = dataRows.slice(0, 30).some((r) => cleanCellValue(r[c]) !== '')
    if (!label && !hasData) continue
    columns.push({
      index: c,
      label: label || `Columna ${c + 1}`,
    })
  }

  const mapping = suggestColumnMapping(columns, dataRows)

  return {
    headerRowIndex: safeHeaderIdx,
    columns,
    dataRows,
    mapping,
  }
}

export function suggestColumnMapping(columns, dataRows) {
  const fields = [
    'documento',
    'nombre',
    'apellidos',
    'estadoAprendiz',
    'competencia',
    'resultado',
    'estado',
  ]
  const candidates = []

  for (const col of columns) {
    for (const field of fields) {
      let score = scoreHeaderForField(col.label, field)
      if (field === 'estado') {
        score += scoreColumnValuesForEstado(dataRows, col.index)
      } else if (field === 'estadoAprendiz') {
        score += scoreColumnValuesForEstadoAprendiz(dataRows, col.index)
      }
      if (score > 0) {
        candidates.push({ field, colIndex: col.index, score })
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score)

  const mapping = {
    documento: null,
    nombre: null,
    apellidos: null,
    estadoAprendiz: null,
    competencia: null,
    resultado: null,
    estado: null,
  }
  const usedCols = new Set()

  for (const item of candidates) {
    if (mapping[item.field] !== null) continue
    if (usedCols.has(item.colIndex)) continue
    mapping[item.field] = item.colIndex
    usedCols.add(item.colIndex)
  }

  return mapping
}

/**
 * Transforma filas crudas según el mapeo elegido en registros listos para mostrar o guardar.
 * Excluye por defecto aprendices en estado retirado o cancelado.
 */
export function mapRowsToEvaluacionesWithStats(
  dataRows,
  mapping,
  { excludeInactiveLearners = true } = {}
) {
  const results = []
  let excludedInactiveRows = 0
  const excludedLearnersSet = new Set()

  for (const row of dataRows) {
    const rawDoc = mapping.documento !== null ? cleanCellValue(row[mapping.documento]) : ''
    const rawNombre = mapping.nombre !== null ? cleanCellValue(row[mapping.nombre]) : ''
    const rawApellidos =
      mapping.apellidos !== null && mapping.apellidos !== undefined
        ? cleanCellValue(row[mapping.apellidos])
        : ''
    const rawEstadoAprendiz =
      mapping.estadoAprendiz !== null && mapping.estadoAprendiz !== undefined
        ? cleanCellValue(row[mapping.estadoAprendiz])
        : ''
    const rawCompetencia =
      mapping.competencia !== null ? cleanCellValue(row[mapping.competencia]) : ''
    const rawResultado =
      mapping.resultado !== null && mapping.resultado !== undefined
        ? cleanCellValue(row[mapping.resultado])
        : ''
    const rawEstado = mapping.estado !== null ? cleanCellValue(row[mapping.estado]) : ''

    const nombreCompleto = [rawNombre, rawApellidos].filter(Boolean).join(' ').trim()

    // Descartar filas vacías o líneas de totales al pie del archivo
    if (!nombreCompleto && !rawDoc) continue
    const normNombre = normalizeText(nombreCompleto)
    if (
      normNombre.startsWith('total ') ||
      normNombre === 'total' ||
      normNombre.startsWith('generado el')
    ) {
      continue
    }
    if (!rawCompetencia && !rawResultado) continue

    if (excludeInactiveLearners && rawEstadoAprendiz && isInactiveLearnerStatus(rawEstadoAprendiz)) {
      excludedInactiveRows += 1
      excludedLearnersSet.add(`${rawDoc}::${nombreCompleto}`.toLowerCase())
      continue
    }

    results.push({
      documento: rawDoc || 'Sin documento',
      nombre_aprendiz: nombreCompleto || `Aprendiz (${rawDoc})`,
      competencia: rawCompetencia || rawResultado || 'Evaluación sin nombre',
      resultado_aprendizaje: rawResultado || null,
      estado_evaluacion: normalizeEvaluationStatus(rawEstado),
      estado_original: rawEstado || '(Vacío)',
    })
  }

  return {
    records: results,
    excludedInactiveRows,
    excludedInactiveLearners: excludedLearnersSet.size,
  }
}

export function mapRowsToEvaluaciones(dataRows, mapping, options) {
  return mapRowsToEvaluacionesWithStats(dataRows, mapping, options).records
}
