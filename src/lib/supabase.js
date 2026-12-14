import { createClient } from '@supabase/supabase-js'

const RUNTIME_CONFIG_KEY = 'control_evaluaciones_supabase_config_v1'

let cachedKey = ''
let cachedClient = null

function isValidConfig(url, anonKey) {
  const cleanUrl = (url ?? '').trim()
  const cleanKey = (anonKey ?? '').trim()
  const hasValidUrl = /^https?:\/\/.+/i.test(cleanUrl)
  const isPlaceholder =
    cleanUrl.includes('tu-proyecto.supabase.co') ||
    cleanKey.includes('tu-clave-anon-publica')
  return Boolean(hasValidUrl && cleanKey && !isPlaceholder)
}

function readRuntimeConfig() {
  try {
    const raw = localStorage.getItem(RUNTIME_CONFIG_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    if (!isValidConfig(parsed.url, parsed.anonKey)) return null
    return {
      url: String(parsed.url).trim().replace(/\/+$/, ''),
      anonKey: String(parsed.anonKey).trim(),
    }
  } catch {
    return null
  }
}

export function getSupabaseConfig() {
  const runtime = readRuntimeConfig()
  if (runtime) {
    return {
      url: runtime.url,
      anonKey: runtime.anonKey,
      source: 'ui',
      isConfigured: true,
    }
  }

  const envUrl = (import.meta.env?.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '')
  const envKey = (import.meta.env?.VITE_SUPABASE_ANON_KEY ?? '').trim()

  if (isValidConfig(envUrl, envKey)) {
    return {
      url: envUrl,
      anonKey: envKey,
      source: 'env',
      isConfigured: true,
    }
  }

  return {
    url: '',
    anonKey: '',
    source: 'none',
    isConfigured: false,
  }
}

export function isSupabaseConfigured() {
  return getSupabaseConfig().isConfigured
}

export function getSupabaseClient() {
  const config = getSupabaseConfig()
  if (!config.isConfigured) {
    cachedKey = ''
    cachedClient = null
    return null
  }

  const cacheSignature = `${config.url}::${config.anonKey}`
  if (cachedClient && cachedKey === cacheSignature) {
    return cachedClient
  }

  cachedKey = cacheSignature
  cachedClient = createClient(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  })
  return cachedClient
}

export function saveRuntimeSupabaseConfig({ url, anonKey }) {
  const cleanUrl = String(url ?? '').trim().replace(/\/+$/, '')
  const cleanKey = String(anonKey ?? '').trim()
  if (!isValidConfig(cleanUrl, cleanKey)) {
    throw new Error('Ingresa una URL válida (https://...) y una clave pública (anon key) válida.')
  }

  localStorage.setItem(
    RUNTIME_CONFIG_KEY,
    JSON.stringify({ url: cleanUrl, anonKey: cleanKey })
  )
  cachedKey = ''
  cachedClient = null
  return getSupabaseConfig()
}

export function clearRuntimeSupabaseConfig() {
  try {
    localStorage.removeItem(RUNTIME_CONFIG_KEY)
  } catch {
    // ignorar errores de almacenamiento
  }
  cachedKey = ''
  cachedClient = null
  return getSupabaseConfig()
}
