import { useState } from 'react'
import {
  Check,
  Cloud,
  Copy,
  Database,
  HardDrive,
  Link2,
  Loader2,
  RefreshCw,
  Unplug,
  X,
} from 'lucide-react'
import schemaSql from '../../supabase/schema.sql?raw'
import {
  clearRuntimeSupabaseConfig,
  saveRuntimeSupabaseConfig,
} from '../lib/supabase'
import { testSupabaseConnection } from '../services/evaluacionesService'

export function SupabaseSetupModal({
  onClose,
  supabaseConfig,
  onConfigChanged,
  onToast,
}) {
  const [urlInput, setUrlInput] = useState(supabaseConfig.url || '')
  const [anonKeyInput, setAnonKeyInput] = useState(supabaseConfig.anonKey || '')
  const [copied, setCopied] = useState(false)
  const [testing, setTesting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(schemaSql)
      setCopied(true)
      onToast?.({
        type: 'success',
        title: 'Script SQL copiado',
        description: 'Pégalo en el SQL Editor del nuevo proyecto en Supabase.',
      })
      setTimeout(() => setCopied(false), 2500)
    } catch {
      onToast?.({
        type: 'error',
        title: 'No se pudo copiar automáticamente',
        description: 'Selecciona el código manualmente o abre supabase/schema.sql.',
      })
    }
  }

  const handleTestConnection = async () => {
    setTesting(true)
    setFormError('')
    try {
      await testSupabaseConnection()
      onToast?.({
        type: 'success',
        title: 'Conexión exitosa con Supabase',
        description: `Tablas accesibles en ${supabaseConfig.url}.`,
      })
    } catch (error) {
      setFormError(error.message)
      onToast?.({
        type: 'error',
        title: 'Error de conexión con Supabase',
        description: error.message,
      })
    } finally {
      setTesting(false)
    }
  }

  const handleConnectNewDatabase = async (event) => {
    event.preventDefault()
    setFormError('')
    setSaving(true)

    try {
      const nextConfig = saveRuntimeSupabaseConfig({
        url: urlInput,
        anonKey: anonKeyInput,
      })

      try {
        await testSupabaseConnection()
        onToast?.({
          type: 'success',
          title: 'Conectado a la nueva base de datos Supabase',
          description: `Proyecto activo: ${nextConfig.url}`,
        })
      } catch (connError) {
        onToast?.({
          type: 'warning',
          title: 'Credenciales guardadas — falta ejecutar el SQL',
          description: `Ejecuta supabase/schema.sql en el nuevo proyecto (${connError.message}).`,
          duration: 6000,
        })
      }

      await onConfigChanged?.(nextConfig)
    } catch (error) {
      setFormError(error.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDisconnect = async () => {
    const nextConfig = clearRuntimeSupabaseConfig()
    setUrlInput(nextConfig.url || '')
    setAnonKeyInput(nextConfig.anonKey || '')
    setFormError('')
    await onConfigChanged?.(nextConfig)
    onToast?.({
      type: 'info',
      title: 'Desconectado de la configuración manual',
      description: nextConfig.isConfigured
        ? `Usando variables de entorno (.env.local): ${nextConfig.url}`
        : 'Aplicación en Modo Local (sin conexión a ninguna base de datos externa).',
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="supabase-setup-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 id="supabase-setup-title" className="text-base font-bold text-slate-900">
                Base de Datos Supabase Dedicada
              </h2>
              <p className="text-xs text-slate-500">
                Conecta un proyecto nuevo e independiente o trabaja en Modo Local
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Estado actual */}
          <div
            className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
              supabaseConfig.isConfigured
                ? 'border-emerald-200 bg-emerald-50/70'
                : 'border-amber-200 bg-amber-50/70'
            }`}
          >
            <div className="flex min-w-0 items-start gap-3">
              {supabaseConfig.isConfigured ? (
                <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              ) : (
                <HardDrive className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">
                  {supabaseConfig.isConfigured
                    ? `Conectado a proyecto independiente (${supabaseConfig.source === 'ui' ? 'Configuración de esta app' : '.env.local'})`
                    : 'Sin base de datos conectada (Modo Local)'}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-600">
                  {supabaseConfig.isConfigured
                    ? supabaseConfig.url
                    : 'Esta app no está conectada a ninguna base de datos existente. Puedes crear un proyecto nuevo en Supabase y pegarlo abajo.'}
                </p>
              </div>
            </div>

            {supabaseConfig.isConfigured && (
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={testing}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60"
                >
                  {testing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Probar
                </button>

                {supabaseConfig.source === 'ui' && (
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <Unplug className="h-3.5 w-3.5" />
                    Desconectar
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Formulario directo para conectar un proyecto nuevo/aislado */}
          <form
            onSubmit={handleConnectNewDatabase}
            className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
          >
            <div>
              <h3 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
                1. Conectar nuevo proyecto de Supabase (aislado)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Crea un proyecto nuevo en{' '}
                <span className="font-medium text-slate-700">supabase.com</span> (aparte del que ya
                tienes) y pega su Project URL y Publishable/Anon Key:
              </p>
            </div>

            <div className="space-y-2.5">
              <div>
                <label
                  htmlFor="supabase-url-input"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Project URL del nuevo proyecto
                </label>
                <input
                  id="supabase-url-input"
                  type="url"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value)
                    setFormError('')
                  }}
                  placeholder="https://nuevo-proyecto-evaluaciones.supabase.co"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden"
                />
              </div>

              <div>
                <label
                  htmlFor="supabase-key-input"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Anon / Publishable Key del nuevo proyecto
                </label>
                <input
                  id="supabase-key-input"
                  type="password"
                  value={anonKeyInput}
                  onChange={(e) => {
                    setAnonKeyInput(e.target.value)
                    setFormError('')
                  }}
                  placeholder="eyJhbGci... o sb_publishable_..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden"
                />
              </div>
            </div>

            {formError && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                {formError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-slate-500">
                También puedes definirlas en <code className="font-semibold">.env.local</code> para
                todo el equipo.
              </span>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Link2 className="h-3.5 w-3.5" />
                )}
                Conectar esta base de datos
              </button>
            </div>
          </form>

          {/* Script SQL para el nuevo proyecto */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                2. Script SQL para el nuevo proyecto (supabase/schema.sql)
              </h3>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copiar SQL
                  </>
                )}
              </button>
            </div>
            <pre className="max-h-56 overflow-auto rounded-xl bg-slate-900 p-3.5 text-xs leading-relaxed text-slate-100">
              {schemaSql}
            </pre>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
