import {
  BookOpen,
  Cloud,
  Database,
  Eye,
  FileUp,
  HardDrive,
  ListChecks,
  Lock,
  LogOut,
  ShieldCheck,
  Upload,
} from 'lucide-react'

const ROLE_BADGE_MAP = {
  superadmin: {
    label: 'Superadmin',
    cls: 'border-violet-200 bg-violet-50 text-violet-900',
  },
  administrador: {
    label: 'Instructor / Admin',
    cls: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  },
  aprendiz: {
    label: 'Aprendiz',
    cls: 'border-slate-200 bg-slate-100 text-slate-800',
  },
}

export function HeaderBar({
  isSupabaseConfigured,
  cloudStatus,
  userSession,
  isAdminRole,
  isSuperadmin,
  adminPreviewAprendiz,
  onToggleAdminPreview,
  showGuide,
  onToggleGuide,
  activeTab,
  onChangeTab,
  onOpenSetup,
  onSignOut,
  onOpenLogin,
  onToggleUpload,
  showUploadPanel,
}) {
  const roleBadge = userSession?.isAuthenticated ? ROLE_BADGE_MAP[userSession.rol] : null

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex items-center justify-between gap-2 py-3">
          {/* Marca */}
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white p-1 shadow-xs">
              <img
                src="/logo-sena.png"
                alt="Logo SENA"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  ControlEvaluaciones
                </h1>
                {roleBadge && (
                  <span
                    className={`hidden rounded-full border px-2 py-0.5 text-[11px] font-semibold sm:inline-flex ${roleBadge.cls}`}
                  >
                    {roleBadge.label}
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-slate-500">
                {userSession?.isAuthenticated
                  ? userSession.nombre || userSession.email
                  : 'Detección de falta de evaluaciones por ficha y competencia'}
              </p>
            </div>
          </div>

          {/* Acciones */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Botón Guía de Uso */}
            <button
              type="button"
              onClick={onToggleGuide}
              title="Manual y Guía de Uso"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors ${
                showGuide
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              <span className="hidden sm:inline">Guía</span>
            </button>

            {/* Previsualizar Vista Aprendiz (para Admin / Superadmin) */}
            {isAdminRole && (
              <button
                type="button"
                onClick={onToggleAdminPreview}
                title="Previsualizar portal de solo lectura del aprendiz"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors ${
                  adminPreviewAprendiz
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Eye className="h-4 w-4" />
                <span className="hidden md:inline">
                  {adminPreviewAprendiz ? 'Volver a Admin' : 'Vista Aprendiz'}
                </span>
              </button>
            )}

            {/* Estado / Configuración Supabase */}
            <button
              type="button"
              onClick={onOpenSetup}
              title="Configuración de Supabase y script SQL"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors ${
                isSupabaseConfigured && cloudStatus !== 'error'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              {isSupabaseConfigured ? (
                <Cloud className="h-4 w-4" />
              ) : (
                <HardDrive className="h-4 w-4" />
              )}
              <span className="hidden lg:inline">
                {isSupabaseConfigured
                  ? cloudStatus === 'error'
                    ? 'Supabase (Revisar)'
                    : 'Supabase'
                  : 'Modo Local'}
              </span>
              <Database className="hidden h-3.5 w-3.5 opacity-60 sm:inline lg:hidden" />
            </button>

            {/* En Modo Local sin login, mantener botón directo Subir */}
            {!isSupabaseConfigured && (
              <button
                type="button"
                onClick={onToggleUpload}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all sm:px-3.5 ${
                  showUploadPanel
                    ? 'border border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200'
                    : 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/25 hover:bg-indigo-700'
                }`}
              >
                <Upload className="h-4 w-4 shrink-0" />
                <span className="sm:hidden">{showUploadPanel ? 'Ocultar' : 'Subir'}</span>
                <span className="hidden sm:inline">
                  {showUploadPanel ? 'Ocultar Carga' : 'Subir Listado'}
                </span>
              </button>
            )}

            {/* Botón Iniciar Sesión / Salir cuando Supabase está activo */}
            {isSupabaseConfigured &&
              (userSession?.isAuthenticated ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  title="Cerrar sesión"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Salir</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Ingresar</span>
                </button>
              ))}
          </div>
        </div>

        {/* Barra de navegación por pestañas para Administrador / Superadmin */}
        {isAdminRole && !adminPreviewAprendiz && !showGuide && (
          <nav
            aria-label="Navegación principal"
            className="-mb-px flex items-center gap-1 overflow-x-auto border-t border-slate-100 pt-1"
          >
            <button
              type="button"
              onClick={() => onChangeTab('evaluaciones')}
              className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                activeTab === 'evaluaciones'
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <ListChecks className="h-4 w-4" />
              Evaluaciones
            </button>

            <button
              type="button"
              onClick={() => onChangeTab('cargar')}
              className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                activeTab === 'cargar'
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <FileUp className="h-4 w-4" />
              Cargar Ficha
            </button>

            {isSuperadmin && (
              <button
                type="button"
                onClick={() => onChangeTab('permisos')}
                className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                  activeTab === 'permisos'
                    ? 'border-violet-600 text-violet-700'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Permisos
              </button>
            )}
          </nav>
        )}
      </div>
    </header>
  )
}
