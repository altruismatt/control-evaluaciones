const STORAGE_KEY = 'control_evaluaciones_local_v1'

function safeReadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { fichas: [], evaluacionesByFichaId: {} }
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') {
      return { fichas: [], evaluacionesByFichaId: {} }
    }
    return {
      fichas: Array.isArray(parsed.fichas) ? parsed.fichas : [],
      evaluacionesByFichaId:
        parsed.evaluacionesByFichaId && typeof parsed.evaluacionesByFichaId === 'object'
          ? parsed.evaluacionesByFichaId
          : {},
    }
  } catch {
    return { fichas: [], evaluacionesByFichaId: {} }
  }
}

function safeWriteStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
    return true
  } catch {
    return false
  }
}

export function getLocalFichas() {
  const { fichas, evaluacionesByFichaId } = safeReadStore()
  return fichas
    .map((ficha) => {
      const rows = evaluacionesByFichaId[ficha.id] ?? []
      const totalPendientes = rows.filter((r) => r.estado_evaluacion === 'POR EVALUAR').length
      return {
        ...ficha,
        source: 'local',
        totalRegistros: rows.length,
        totalPendientes,
      }
    })
    .sort((a, b) => new Date(b.creado_en) - new Date(a.creado_en))
}

export function getLocalEvaluacionesByFicha(fichaId) {
  const { evaluacionesByFichaId } = safeReadStore()
  return evaluacionesByFichaId[fichaId] ?? []
}

export function saveLocalFichaAndEvaluaciones({
  numeroFicha,
  programa,
  evaluaciones,
  replaceExisting = true,
}) {
  const store = safeReadStore()
  const now = new Date().toISOString()
  const cleanNumero = String(numeroFicha).trim()
  const cleanPrograma = String(programa || '').trim()

  const existingIndex = store.fichas.findIndex(
    (f) => f.numero_ficha.toLowerCase() === cleanNumero.toLowerCase()
  )

  let ficha
  if (existingIndex >= 0) {
    ficha = {
      ...store.fichas[existingIndex],
      numero_ficha: cleanNumero,
      programa: cleanPrograma || store.fichas[existingIndex].programa || '',
      creado_en: now,
    }
    store.fichas[existingIndex] = ficha
  } else {
    ficha = {
      id: `local-${cleanNumero}-${Date.now()}`,
      numero_ficha: cleanNumero,
      programa: cleanPrograma,
      creado_en: now,
      source: 'local',
    }
    store.fichas.unshift(ficha)
  }

  const normalizedRows = evaluaciones.map((row, idx) => ({
    id: `local-ev-${Date.now()}-${idx}`,
    ficha_id: ficha.id,
    documento: row.documento,
    nombre_aprendiz: row.nombre_aprendiz,
    competencia: row.competencia,
    resultado_aprendizaje: row.resultado_aprendizaje || null,
    estado_evaluacion: row.estado_evaluacion,
    fecha_carga: now,
  }))

  const existingRows = store.evaluacionesByFichaId[ficha.id] ?? []
  const mergedRows = replaceExisting ? normalizedRows : [...existingRows, ...normalizedRows]
  store.evaluacionesByFichaId[ficha.id] = mergedRows

  const persisted = safeWriteStore(store)

  return {
    ficha: {
      ...ficha,
      source: 'local',
      totalRegistros: mergedRows.length,
      totalPendientes: mergedRows.filter((r) => r.estado_evaluacion === 'POR EVALUAR').length,
    },
    evaluaciones: mergedRows,
    persistedToStorage: persisted,
  }
}

export function deleteLocalFicha(fichaId) {
  const store = safeReadStore()
  store.fichas = store.fichas.filter((f) => f.id !== fichaId)
  delete store.evaluacionesByFichaId[fichaId]
  safeWriteStore(store)
}
