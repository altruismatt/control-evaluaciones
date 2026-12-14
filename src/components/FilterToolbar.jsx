import { useEffect, useRef, useState } from 'react'
import {
  ChevronDown,
  Cloud,
  Download,
  FileSpreadsheet,
  FileText,
  HardDrive,
  Layers,
  List,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { AprendizSelectorMenu } from './AprendizSelectorMenu'

export function FilterToolbar({
  fichas,
  selectedFichaId,
  onSelectFicha,
  onDeleteFicha,
  onRefreshCloud,
  isRefreshing,
  learners,
  selectedLearnerKey,
  onSelectLearner,
  searchQuery,
  onSearchChange,
  selectedCompetency,
  onSelectCompetency,
  competencyOptions,
  viewMode,
  onChangeViewMode,
  filteredCount,
  totalPendingCount,
  totalAllCount = 0,
  onlyCritical,
  onClearFilters,
  onExport,
}) {
  const [exportOpen, setExportOpen] = useState(false)
  const [confirmDeleteFichaId, setConfirmDeleteFichaId] = useState(null)
  const exportMenuRef = useRef(null)

  const selectedFicha = fichas.find((f) => String(f.id) === String(selectedFichaId)) ?? null
  const confirmDelete = Boolean(selectedFicha && confirmDeleteFichaId === String(selectedFicha.id))
  const hasActiveFilters = Boolean(searchQuery.trim() || selectedCompetency || onlyCritical)

  useEffect(() => {
    if (!exportOpen) return undefined
    const handleOutside = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setExportOpen(false)
      }
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') setExportOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [exportOpen])

  return (
    <section
      aria-label="Filtros y controles de vista"
      className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      {/* Fila 1: Selector de Ficha + Acciones de Ficha + Exportar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <label htmlFor="ficha-selector" className="mb-1 block text-xs font-semibold text-slate-600">
              Ficha activa
            </label>
            <div className="flex min-w-0 items-center gap-2">
              <select
                id="ficha-selector"
                value={selectedFichaId ? String(selectedFichaId) : ''}
                onChange={(e) => onSelectFicha(e.target.value)}
                disabled={fichas.length === 0}
                className="w-full min-w-0 max-w-full truncate rounded-xl border border-slate-300 bg-slate-50/70 px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden disabled:opacity-60"
              >
                {fichas.length === 0 ? (
                  <option value="">No hay fichas cargadas aún</option>
                ) : (
                  fichas.map((ficha) => (
                    <option key={ficha.id} value={String(ficha.id)}>
                      Ficha {ficha.numero_ficha}
                      {ficha.programa ? ` — ${ficha.programa}` : ''} (
                      {ficha.source === 'cloud' ? 'Nube' : 'Local'})
                    </option>
                  ))
                )}
              </select>

              {selectedFicha && (
                <span
                  title={
                    selectedFicha.source === 'cloud'
                      ? 'Guardada en Supabase'
                      : 'Almacenada localmente en este navegador'
                  }
                  className={`hidden shrink-0 items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold sm:inline-flex ${
                    selectedFicha.source === 'cloud'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-slate-100 text-slate-700'
                  }`}
                >
                  {selectedFicha.source === 'cloud' ? (
                    <Cloud className="h-3.5 w-3.5" />
                  ) : (
                    <HardDrive className="h-3.5 w-3.5" />
                  )}
                  {selectedFicha.source === 'cloud' ? 'Nube' : 'Local'}
                </span>
              )}
            </div>
          </div>

          {selectedFicha && (
            <div className="flex items-end gap-2 self-start sm:self-end">
              {selectedFicha.source === 'cloud' && onRefreshCloud && (
                <button
                  type="button"
                  onClick={onRefreshCloud}
                  disabled={isRefreshing}
                  title="Actualizar desde Supabase"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span className="sm:hidden">Actualizar</span>
                </button>
              )}

              {confirmDelete ? (
                <div className="flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-2.5">
                  <span className="text-xs font-semibold text-rose-800">¿Eliminar?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteFicha(selectedFicha)
                      setConfirmDeleteFichaId(null)
                    }}
                    className="rounded-lg bg-rose-600 px-2 py-1 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    Sí
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteFichaId(null)}
                    className="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteFichaId(String(selectedFicha.id))}
                  title="Eliminar ficha seleccionada"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="sm:hidden">Eliminar</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Botón Exportar Reportes a Excel/CSV */}
        <div className="relative self-stretch sm:self-end" ref={exportMenuRef}>
          <button
            type="button"
            disabled={filteredCount === 0 && totalAllCount === 0}
            onClick={() => setExportOpen((prev) => !prev)}
            className="inline-flex h-10.5 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 lg:w-auto"
          >
            <Download className="h-4 w-4" />
            <span>Exportar Reportes</span>
            <ChevronDown className="h-4 w-4 opacity-80" />
          </button>

          {exportOpen && (
            <div className="absolute right-0 z-20 mt-2 w-full min-w-68 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl sm:w-76">
              <p className="px-3 pt-1.5 pb-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Solo Pendientes ({filteredCount})
              </p>
              <button
                type="button"
                disabled={filteredCount === 0}
                onClick={() => {
                  setExportOpen(false)
                  onExport('pending', 'xlsx')
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-slate-800 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-semibold">Pendientes en Excel (.xlsx)</p>
                  <p className="text-[11px] text-slate-500">Solo evaluaciones por calificar</p>
                </div>
              </button>
              <button
                type="button"
                disabled={filteredCount === 0}
                onClick={() => {
                  setExportOpen(false)
                  onExport('pending', 'csv')
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-slate-800 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <FileText className="h-4 w-4 shrink-0 text-sky-600" />
                <div>
                  <p className="font-semibold">Pendientes en CSV (.csv)</p>
                  <p className="text-[11px] text-slate-500">Archivo plano UTF-8</p>
                </div>
              </button>

              <div className="my-1.5 border-t border-slate-100" />

              <p className="px-3 pt-1 pb-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Reporte General de la Ficha ({totalAllCount})
              </p>
              <button
                type="button"
                disabled={totalAllCount === 0}
                onClick={() => {
                  setExportOpen(false)
                  onExport('general', 'xlsx')
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-slate-800 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <FileSpreadsheet className="h-4 w-4 shrink-0 text-indigo-600" />
                <div>
                  <p className="font-semibold">General en Excel (.xlsx)</p>
                  <p className="text-[11px] text-slate-500">Aprobados, no aprobados, pendientes y resumen</p>
                </div>
              </button>
              <button
                type="button"
                disabled={totalAllCount === 0}
                onClick={() => {
                  setExportOpen(false)
                  onExport('general', 'csv')
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-slate-800 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <FileText className="h-4 w-4 shrink-0 text-sky-600" />
                <div>
                  <p className="font-semibold">General en CSV (.csv)</p>
                  <p className="text-[11px] text-slate-500">Todos los resultados de aprendices activos</p>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Fila 2: Selector desplegable de Aprendices de la Ficha */}
      <AprendizSelectorMenu
        learners={learners}
        selectedLearnerKey={selectedLearnerKey}
        onSelectLearner={onSelectLearner}
      />

      {/* Fila 3: Buscador + Filtro por Competencia (cuando no hay un aprendiz individual seleccionado) */}
      {!selectedLearnerKey && (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="relative md:col-span-6">
          <label htmlFor="instant-search" className="sr-only">
            Buscar aprendiz, documento o competencia
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="instant-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por nombre del aprendiz, documento o competencia..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-9 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="min-w-0 md:col-span-6">
          <label htmlFor="competency-filter" className="sr-only">
            Filtrar por competencia específica
          </label>
          <select
            id="competency-filter"
            value={selectedCompetency}
            onChange={(e) => onSelectCompetency(e.target.value)}
            className="w-full min-w-0 max-w-full truncate rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden"
          >
            <option value="">
              Todas las competencias ({competencyOptions.length})
            </option>
            {competencyOptions.map((comp) => (
              <option key={comp.name} value={comp.name}>
                {comp.name} ({comp.count} pendientes)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Fila 3: Conteo + Toggle de Vistas */}
      <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span>
            Mostrando <strong className="tabular-nums text-slate-900">{filteredCount}</strong> de{' '}
            <strong className="tabular-nums text-slate-900">{totalPendingCount}</strong>{' '}
            evaluaciones pendientes
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700 hover:bg-slate-200"
            >
              <X className="h-3 w-3" />
              Limpiar filtros
            </button>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Modo de visualización"
          className="grid grid-cols-3 rounded-xl bg-slate-100 p-1 sm:inline-flex"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'detail'}
            onClick={() => onChangeViewMode('detail')}
            className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all sm:gap-1.5 sm:px-3 sm:text-xs ${
              viewMode === 'detail'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Listado</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'by-learner'}
            onClick={() => onChangeViewMode('by-learner')}
            className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all sm:gap-1.5 sm:px-3 sm:text-xs ${
              viewMode === 'by-learner'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Por Aprendiz</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'by-competency'}
            onClick={() => onChangeViewMode('by-competency')}
            className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all sm:gap-1.5 sm:px-3 sm:text-xs ${
              viewMode === 'by-competency'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Por Competencia</span>
          </button>
        </div>
      </div>
        </>
      )}
    </section>
  )
}
