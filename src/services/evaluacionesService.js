import { getSupabaseClient } from '../lib/supabase'

const PAGE_SIZE = 1000
const INSERT_BATCH_SIZE = 500

function ensureSupabase() {
  const client = getSupabaseClient()
  if (!client) {
    throw new Error(
      'Supabase no está configurado. Conecta un proyecto nuevo en Configuración o define VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.'
    )
  }
  return client
}

/**
 * Prueba básica de conectividad con la tabla `fichas` en Supabase.
 */
export async function testSupabaseConnection() {
  const client = ensureSupabase()
  const { error } = await client.from('fichas').select('id', { count: 'exact', head: true })
  if (error) {
    throw new Error(error.message || 'No se pudo consultar la tabla fichas en Supabase.')
  }
  return true
}

/**
 * Obtiene todas las fichas almacenadas en Supabase junto con el conteo de evaluaciones pendientes.
 */
export async function fetchCloudFichas() {
  const client = ensureSupabase()
  const { data: fichas, error } = await client
    .from('fichas')
    .select('id, numero_ficha, programa, creado_en')
    .order('creado_en', { ascending: false })

  if (error) {
    throw new Error(`Error al cargar fichas desde Supabase: ${error.message}`)
  }

  return (fichas ?? []).map((ficha) => ({
    ...ficha,
    source: 'cloud',
  }))
}

/**
 * Obtiene todas las evaluaciones de una ficha paginando en bloques de 1000 filas
 * para evitar el límite por defecto de PostgREST.
 */
export async function fetchCloudEvaluacionesByFicha(fichaId) {
  const client = ensureSupabase()
  const allRows = []
  let from = 0

  while (true) {
    const to = from + PAGE_SIZE - 1
    const { data, error } = await client
      .from('evaluaciones_aprendices')
      .select(
        'id, ficha_id, documento, nombre_aprendiz, competencia, resultado_aprendizaje, estado_evaluacion, fecha_carga'
      )
      .eq('ficha_id', fichaId)
      .order('id', { ascending: true })
      .range(from, to)

    if (error) {
      throw new Error(`Error al consultar evaluaciones de la ficha: ${error.message}`)
    }

    if (!data || data.length === 0) break
    allRows.push(...data)
    if (data.length < PAGE_SIZE) break
    from += PAGE_SIZE
  }

  return allRows
}

/**
 * Crea o actualiza una ficha y guarda sus evaluaciones en Supabase por lotes.
 */
export async function saveCloudFichaAndEvaluaciones({
  numeroFicha,
  programa,
  evaluaciones,
  replaceExisting = true,
}) {
  const client = ensureSupabase()
  const cleanNumero = String(numeroFicha).trim()
  const cleanPrograma = String(programa || '').trim()

  const { data: fichaRow, error: fichaError } = await client
    .from('fichas')
    .upsert(
      {
        numero_ficha: cleanNumero,
        programa: cleanPrograma,
      },
      { onConflict: 'numero_ficha' }
    )
    .select('id, numero_ficha, programa, creado_en')
    .single()

  if (fichaError || !fichaRow) {
    throw new Error(`Error al guardar la ficha en Supabase: ${fichaError?.message ?? 'Respuesta vacía'}`)
  }

  if (replaceExisting) {
    const { error: deleteError } = await client
      .from('evaluaciones_aprendices')
      .delete()
      .eq('ficha_id', fichaRow.id)

    if (deleteError) {
      throw new Error(
        `No se pudieron limpiar los registros anteriores de la ficha: ${deleteError.message}`
      )
    }
  }

  const now = new Date().toISOString()
  const payload = evaluaciones.map((row) => ({
    ficha_id: fichaRow.id,
    documento: row.documento,
    nombre_aprendiz: row.nombre_aprendiz,
    competencia: row.competencia,
    resultado_aprendizaje: row.resultado_aprendizaje || null,
    estado_evaluacion: row.estado_evaluacion,
    fecha_carga: now,
  }))

  for (let i = 0; i < payload.length; i += INSERT_BATCH_SIZE) {
    const batch = payload.slice(i, i + INSERT_BATCH_SIZE)
    const { error: insertError } = await client.from('evaluaciones_aprendices').insert(batch)
    if (insertError) {
      throw new Error(
        `Error al insertar evaluaciones (lote ${Math.floor(i / INSERT_BATCH_SIZE) + 1}): ${insertError.message}`
      )
    }
  }

  const savedRows = await fetchCloudEvaluacionesByFicha(fichaRow.id)

  return {
    ficha: {
      ...fichaRow,
      source: 'cloud',
      totalRegistros: savedRows.length,
      totalPendientes: savedRows.filter((r) => r.estado_evaluacion === 'POR EVALUAR').length,
    },
    evaluaciones: savedRows,
  }
}

/**
 * Elimina una ficha y en cascada sus evaluaciones en Supabase.
 */
export async function deleteCloudFicha(fichaId) {
  const client = ensureSupabase()
  const { error } = await client.from('fichas').delete().eq('id', fichaId)
  if (error) {
    throw new Error(`No se pudo eliminar la ficha en Supabase: ${error.message}`)
  }
}
