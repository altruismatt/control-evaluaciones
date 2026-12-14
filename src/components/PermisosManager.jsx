import { useCallback, useEffect, useMemo, useState } from 'react'
import { Loader2, Plus, RefreshCw, Search, ShieldCheck, Trash2, X } from 'lucide-react'
import {
  deletePerfilUsuario,
  fetchPerfilesUsuarios,
  updatePerfilRol,
  upsertPerfilUsuario,
} from '../services/authService'
import { normalizeText } from '../utils/evaluationNormalizer'

const ROLE_META = {
  superadmin: {
    label: 'Superadmin',
    badge: 'border-violet-200 bg-violet-50 text-violet-900',
    desc: 'Acceso total + asigna permisos',
  },
  administrador: {
    label: 'Administrador (Instructor)',
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    desc: 'Carga fichas, detecta pendientes y exporta',
  },
  aprendiz: {
    label: 'Aprendiz',
    badge: 'border-slate-200 bg-slate-100 text-slate-700',
    desc: 'Solo lectura básica',
  },
}

export function PermisosManager({ currentEmail, notify }) {
  const [perfiles, setPerfiles] = useState([])
  const [loading, setLoading] = useState(false)

  const [email, setEmail] = useState('')
  const [rol, setRol] = useState('administrador')
  const [nombre, setNombre] = useState('')
  const [documento, setDocumento] = useState('')
  const [savingNew, setSavingNew] = useState(false)

  const [searchQuery, setSearchQuery] = useState('')
  const [updatingEmail, setUpdatingEmail] = useState('')
  const [confirmDeleteEmail, setConfirmDeleteEmail] = useState('')
  const [deletingEmail, setDeletingEmail] = useState('')

  const loadPerfiles = useCallback(async () => {
    setLoading(true)
    try {
      const list = await fetchPerfilesUsuarios()
      setPerfiles(list)
    } catch (err) {
      notify({
        type: 'error',
        title: 'Error al cargar permisos',
        description: err.message,
      })
    } finally {
      setLoading(false)
    }
  }, [notify])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPerfiles()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadPerfiles])

  const superadminCount = useMemo(
    () => perfiles.filter((p) => p.rol === 'superadmin').length,
    [perfiles]
  )

  const filteredPerfiles = useMemo(() => {
    const q = normalizeText(searchQuery)
    if (!q) return perfiles
    return perfiles.filter(
      (p) =>
        normalizeText(p.email).includes(q) ||
        normalizeText(p.nombre).includes(q) ||
        String(p.documento ?? '').includes(q) ||
        normalizeText(p.rol).includes(q)
    )
  }, [perfiles, searchQuery])

  const handleAssignSubmit = async (e) => {
    e.preventDefault()
    setSavingNew(true)
    try {
      const saved = await upsertPerfilUsuario({ email, rol, nombre, documento })
      setPerfiles((prev) => {
        const rest = prev.filter((p) => p.email !== saved.email)
        return [saved, ...rest]
      })
      setEmail('')
      setNombre('')
      setDocumento('')
      notify({
        type: 'success',
        title: 'Permiso guardado',
        description: `${saved.email} ahora tiene rol ${ROLE_META[saved.rol]?.label || saved.rol}.`,
      })
    } catch (err) {
      notify({
        type: 'error',
        title: 'No se pudo asignar el permiso',
        description: err.message,
      })
    } finally {
      setSavingNew(false)
    }
  }

  const handleChangeRol = async (targetPerfil, nextRol) => {
    if (targetPerfil.rol === nextRol) return
    if (
      targetPerfil.email.toLowerCase() === currentEmail.toLowerCase() &&
      targetPerfil.rol === 'superadmin' &&
      nextRol !== 'superadmin' &&
      superadminCount <= 1
    ) {
      notify({
        type: 'warning',
        title: 'Acción bloqueada',
        description: 'No puedes quitarte el rol Superadmin siendo el único en el sistema.',
      })
      return
    }

    setUpdatingEmail(targetPerfil.email)
    try {
      const updated = await updatePerfilRol(targetPerfil.email, nextRol)
      setPerfiles((prev) => prev.map((p) => (p.email === updated.email ? updated : p)))
      notify({
        type: 'success',
        title: 'Rol actualizado',
        description: `${updated.email} → ${ROLE_META[updated.rol]?.label || updated.rol}`,
      })
    } catch (err) {
      notify({
        type: 'error',
        title: 'Error al cambiar rol',
        description: err.message,
      })
    } finally {
      setUpdatingEmail('')
    }
  }

  const handleDelete = async (targetEmail) => {
    if (targetEmail.toLowerCase() === currentEmail.toLowerCase()) {
      notify({
        type: 'warning',
        title: 'Acción bloqueada',
        description: 'No puedes eliminar tu propio permiso mientras estás conectado.',
      })
      return
    }

    setDeletingEmail(targetEmail)
    try {
      await deletePerfilUsuario(targetEmail)
      setPerfiles((prev) => prev.filter((p) => p.email !== targetEmail))
      setConfirmDeleteEmail('')
      notify({
        type: 'info',
        title: 'Permiso eliminado',
        description: `${targetEmail} ya no tiene acceso privilegiado.`,
      })
    } catch (err) {
      notify({
        type: 'error',
        title: 'Error al eliminar',
        description: err.message,
      })
    } finally {
      setDeletingEmail('')
    }
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-950">Gestión de Permisos y Roles</h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              Otorga acceso de Administrador (Instructor), Aprendiz o Superadmin por correo.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-900">
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
            Superadmin
          </span>
        </div>

        <form onSubmit={handleAssignSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <label htmlFor="perm-email" className="mb-1 block text-xs font-semibold text-slate-700">
              Correo electrónico
            </label>
            <input
              id="perm-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="instructor@sena.edu.co"
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-hidden focus:border-indigo-600"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="perm-rol" className="mb-1 block text-xs font-semibold text-slate-700">
              Rol asignado
            </label>
            <select
              id="perm-rol"
              value={rol}
              onChange={(e) => setRol(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 outline-hidden focus:border-indigo-600"
            >
              <option value="administrador">Administrador (Instructor)</option>
              <option value="aprendiz">Aprendiz (Solo lectura)</option>
              <option value="superadmin">Superadmin (Da permisos)</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="perm-nombre"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Nombre (opcional)
            </label>
            <input
              id="perm-nombre"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Nombre completo"
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-hidden focus:border-indigo-600"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="perm-doc" className="mb-1 block text-xs font-semibold text-slate-700">
              Documento
            </label>
            <input
              id="perm-doc"
              type="text"
              inputMode="numeric"
              value={documento}
              onChange={(e) => setDocumento(e.target.value.replace(/\D/g, ''))}
              placeholder="Opcional"
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 outline-hidden focus:border-indigo-600"
            />
          </div>

          <div className="flex justify-end md:col-span-12">
            <button
              type="submit"
              disabled={savingNew}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {savingNew ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Guardar permiso
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por correo, nombre o rol..."
              className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white py-1.5 pr-9 pl-9 text-sm text-slate-900 outline-hidden focus:border-indigo-600"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={loadPerfiles}
            disabled={loading}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>

        {loading && perfiles.length === 0 ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
          </div>
        ) : filteredPerfiles.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No hay usuarios registrados que coincidan con la búsqueda.
          </p>
        ) : (
          <div className="space-y-2.5">
            {filteredPerfiles.map((perfil) => {
              const meta = ROLE_META[perfil.rol] || ROLE_META.aprendiz
              const isSelf = perfil.email.toLowerCase() === currentEmail.toLowerCase()
              const isConfirmingDelete = confirmDeleteEmail === perfil.email

              return (
                <article
                  key={perfil.email}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold text-slate-900">{perfil.email}</p>
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                      >
                        {meta.label}
                      </span>
                      {isSelf && (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                          Tú
                        </span>
                      )}
                    </div>
                    {(perfil.nombre || perfil.documento) && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        {perfil.nombre || 'Sin nombre'}
                        {perfil.documento ? ` · Doc: ${perfil.documento}` : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Cambiar rol de ${perfil.email}`}
                      value={perfil.rol}
                      disabled={updatingEmail === perfil.email}
                      onChange={(e) => handleChangeRol(perfil, e.target.value)}
                      className="min-h-[36px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-800 outline-hidden focus:border-indigo-600 disabled:opacity-60"
                    >
                      <option value="aprendiz">Aprendiz</option>
                      <option value="administrador">Administrador</option>
                      <option value="superadmin">Superadmin</option>
                    </select>

                    {!isSelf &&
                      (isConfirmingDelete ? (
                        <div className="flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2 py-1">
                          <button
                            type="button"
                            disabled={deletingEmail === perfil.email}
                            onClick={() => handleDelete(perfil.email)}
                            className="rounded-lg bg-rose-600 px-2 py-1 text-xs font-bold text-white"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteEmail('')}
                            className="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-slate-700"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteEmail(perfil.email)}
                          title="Eliminar permiso"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ))}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
