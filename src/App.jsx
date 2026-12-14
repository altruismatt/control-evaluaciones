import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, FileSearch, Loader2 } from 'lucide-react'
import { AprendizPortalView } from './components/AprendizPortalView'
import { AprendizResultsView } from './components/AprendizResultsView'
import { AuthLoginView } from './components/AuthLoginView'
import { ColumnMapperModal } from './components/ColumnMapperModal'
import { CriticalAlertBanner } from './components/CriticalAlertBanner'
import { FilterToolbar } from './components/FilterToolbar'
import { GroupedByCompetencyView } from './components/GroupedByCompetencyView'
import { GroupedByLearnerView } from './components/GroupedByLearnerView'
import { GuiaUsuarioView } from './components/GuiaUsuarioView'
import { HeaderBar } from './components/HeaderBar'
import { MetricsCards } from './components/MetricsCards'
import { PendingDetailView } from './components/PendingDetailView'
import { PermisosManager } from './components/PermisosManager'
import { SupabaseSetupModal } from './components/SupabaseSetupModal'
import { ToastContainer } from './components/ToastContainer'
import { UploadDropzone } from './components/UploadDropzone'
import { useToast } from './hooks/useToast'
import { getSupabaseClient, getSupabaseConfig } from './lib/supabase'
import { getCurrentUserSession, signOutUser } from './services/authService'
import {
  deleteCloudFicha,
  fetchCloudEvaluacionesByFicha,
  fetchCloudFichas,
  saveCloudFichaAndEvaluaciones,
} from './services/evaluacionesService'
import {
  deleteLocalFicha,
  getLocalEvaluacionesByFicha,
  getLocalFichas,
  saveLocalFichaAndEvaluaciones,
} from './services/localStorageService'
import { normalizeText } from './utils/evaluationNormalizer'
import {
  exportGeneralFichaReport,
  exportIndividualLearnerReport,
  exportPendingReport,
} from './utils/exportReport'
import { parseEvaluationFile } from './utils/fileParser'
import { createSampleDataset } from './utils/sampleData'

function makeLearnerKey(row) {
  return `${row.documento}::${row.nombre_aprendiz}`.toLowerCase()
}

export default function App() {
  const { toasts, showToast, dismissToast } = useToast()

  const [supabaseConfig, setSupabaseConfig] = useState(() => getSupabaseConfig())
  const [cloudStatus, setCloudStatus] = useState(() =>
    getSupabaseConfig().isConfigured ? 'loading' : 'local'
  )

  const [userSession, setUserSession] = useState({
    checked: false,
    isAuthenticated: false,
    email: '',
    rol: '', // 'superadmin' | 'administrador' | 'aprendiz'
    nombre: '',
    documento: '',
  })
  const userSessionRef = useRef(userSession)
  useEffect(() => {
    userSessionRef.current = userSession
  }, [userSession])

  const [authScreenMode, setAuthScreenMode] = useState('login') // 'login' | 'quick-lookup'
  const [adminPreviewAprendiz, setAdminPreviewAprendiz] = useState(false)
  const [showGuide, setShowGuide] = useState(false)
  const [activeTab, setActiveTab] = useState('evaluaciones') // 'evaluaciones' | 'cargar' | 'permisos'

  const [fichas, setFichas] = useState([])
  const [selectedFichaId, setSelectedFichaId] = useState('')
  const [evaluaciones, setEvaluaciones] = useState([])

  const [isLoadingInitial, setIsLoadingInitial] = useState(true)
  const [isLoadingRows, setIsLoadingRows] = useState(false)
  const [isParsing, setIsParsing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const [parsedWorkbook, setParsedWorkbook] = useState(null)
  const [showUploadPanel, setShowUploadPanel] = useState(true)
  const [showSetupModal, setShowSetupModal] = useState(false)

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCompetency, setSelectedCompetency] = useState('')
  const [selectedLearnerKey, setSelectedLearnerKey] = useState('')
  const [onlyCritical, setOnlyCritical] = useState(false)
  const [viewMode, setViewMode] = useState('detail')

  const isSuperadmin = userSession.isAuthenticated && userSession.rol === 'superadmin'
  const isAdminRole =
    userSession.isAuthenticated &&
    (userSession.rol === 'superadmin' || userSession.rol === 'administrador')

  const effectiveGuideRole = useMemo(() => {
    if (!supabaseConfig.isConfigured) return 'administrador'
    if (!userSession.isAuthenticated) return 'visitante'
    if (adminPreviewAprendiz) return 'aprendiz'
    return userSession.rol || 'aprendiz'
  }, [supabaseConfig.isConfigured, userSession.isAuthenticated, userSession.rol, adminPreviewAprendiz])

  const loadEvaluacionesForFicha = useCallback(
    async (ficha) => {
      if (!ficha) {
        setEvaluaciones([])
        return
      }
      setIsLoadingRows(true)
      try {
        if (ficha.source === 'cloud') {
          const rows = await fetchCloudEvaluacionesByFicha(ficha.id)
          setEvaluaciones(rows)
        } else {
          setEvaluaciones(getLocalEvaluacionesByFicha(ficha.id))
        }
      } catch (error) {
        setEvaluaciones([])
        showToast({
          type: 'error',
          title: 'Error al cargar evaluaciones',
          description: error.message,
        })
      } finally {
        setIsLoadingRows(false)
      }
    },
    [showToast]
  )

  const refreshAllFichas = useCallback(
    async (preferredFichaId = null, configOverride = null, sessionOverride = null) => {
      const activeConfig = configOverride ?? getSupabaseConfig()
      const currentSession = sessionOverride ?? userSessionRef.current
      const localList = getLocalFichas()
      let cloudList = []

      const canReadCloud =
        activeConfig.isConfigured &&
        currentSession?.isAuthenticated &&
        (currentSession.rol === 'superadmin' || currentSession.rol === 'administrador')

      if (activeConfig.isConfigured) {
        if (canReadCloud) {
          try {
            cloudList = await fetchCloudFichas()
            setCloudStatus('connected')
          } catch (error) {
            setCloudStatus('error')
            showToast({
              type: 'warning',
              title: 'No se pudo consultar Supabase',
              description: `${error.message} Puedes revisar Configuración / Script SQL.`,
            })
          }
        } else {
          setCloudStatus('connected')
        }
      } else {
        setCloudStatus('local')
      }

      const combined = [...cloudList, ...localList]
      setFichas(combined)

      if (combined.length > 0) {
        const target =
          combined.find((f) => String(f.id) === String(preferredFichaId)) ?? combined[0]
        setSelectedFichaId(String(target.id))
        setShowUploadPanel(false)
        await loadEvaluacionesForFicha(target)
      } else {
        setSelectedFichaId('')
        setEvaluaciones([])
        setShowUploadPanel(true)
      }
    },
    [loadEvaluacionesForFicha, showToast]
  )

  const bootstrapApp = useCallback(
    async (configOverride = null) => {
      const activeConfig = configOverride ?? getSupabaseConfig()
      setIsLoadingInitial(true)

      if (!activeConfig.isConfigured) {
        const emptySession = {
          checked: true,
          isAuthenticated: false,
          email: '',
          rol: '',
          nombre: '',
          documento: '',
        }
        setUserSession(emptySession)
        await refreshAllFichas(null, activeConfig, emptySession)
        setIsLoadingInitial(false)
        return
      }

      try {
        const status = await getCurrentUserSession()
        const nextSession = { checked: true, ...status }
        setUserSession(nextSession)
        await refreshAllFichas(null, activeConfig, nextSession)
      } catch (error) {
        setUserSession({
          checked: true,
          isAuthenticated: false,
          email: '',
          rol: '',
          nombre: '',
          documento: '',
        })
        setCloudStatus('error')
        showToast({
          type: 'warning',
          title: 'Revisa el Script SQL en Supabase',
          description: error.message,
        })
      } finally {
        setIsLoadingInitial(false)
      }
    },
    [refreshAllFichas, showToast]
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      bootstrapApp()
    }, 0)
    return () => clearTimeout(timer)
  }, [bootstrapApp])

  // Escuchar cambios de sesión de Supabase Auth
  useEffect(() => {
    if (!supabaseConfig.isConfigured) return undefined
    const client = getSupabaseClient()
    if (!client) return undefined

    const { data } = client.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setUserSession({
          checked: true,
          isAuthenticated: false,
          email: '',
          rol: '',
          nombre: '',
          documento: '',
        })
        setAdminPreviewAprendiz(false)
        setActiveTab('evaluaciones')
      }
    })

    return () => {
      data?.subscription?.unsubscribe()
    }
  }, [supabaseConfig.isConfigured, supabaseConfig.url])

  const handleSupabaseConfigChanged = async (nextConfig) => {
    setSupabaseConfig(nextConfig)
    setAdminPreviewAprendiz(false)
    setAuthScreenMode('login')
    await bootstrapApp(nextConfig)
  }

  const handleAuthSuccess = async (profile) => {
    const nextSession = { checked: true, ...profile }
    setUserSession(nextSession)
    setAuthScreenMode('login')
    setAdminPreviewAprendiz(false)
    setShowGuide(false)
    setActiveTab('evaluaciones')
    await refreshAllFichas(null, supabaseConfig, nextSession)
  }

  const handleSignOut = async () => {
    await signOutUser()
    setUserSession({
      checked: true,
      isAuthenticated: false,
      email: '',
      rol: '',
      nombre: '',
      documento: '',
    })
    setAdminPreviewAprendiz(false)
    setShowGuide(false)
    setAuthScreenMode('login')
    showToast({ type: 'info', title: 'Sesión cerrada' })
  }

  const activeFicha = useMemo(
    () => fichas.find((f) => String(f.id) === String(selectedFichaId)) ?? null,
    [fichas, selectedFichaId]
  )

  const handleSelectFicha = async (newId) => {
    setSelectedFichaId(newId)
    setSelectedLearnerKey('')
    setSearchQuery('')
    setSelectedCompetency('')
    setOnlyCritical(false)
    const target = fichas.find((f) => String(f.id) === String(newId))
    await loadEvaluacionesForFicha(target)
  }

  const handleFileSelected = async (file) => {
    setIsParsing(true)
    try {
      const parsed = await parseEvaluationFile(file)
      setParsedWorkbook(parsed)
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo leer el archivo',
        description: error.message,
      })
    } finally {
      setIsParsing(false)
    }
  }

  const handleConfirmImport = async ({
    numeroFicha,
    programa,
    evaluaciones: mappedRows,
    saveToCloud,
    replaceExisting,
  }) => {
    setIsSaving(true)
    try {
      let savedResult
      let usedLocalFallback = false

      if (saveToCloud) {
        try {
          savedResult = await saveCloudFichaAndEvaluaciones({
            numeroFicha,
            programa,
            evaluaciones: mappedRows,
            replaceExisting,
          })
          setCloudStatus('connected')
        } catch (cloudError) {
          usedLocalFallback = true
          setCloudStatus('error')
          savedResult = saveLocalFichaAndEvaluaciones({
            numeroFicha,
            programa,
            evaluaciones: mappedRows,
            replaceExisting,
          })
          showToast({
            type: 'warning',
            title: 'Error en Supabase — guardado localmente',
            description: cloudError.message,
            duration: 6000,
          })
        }
      } else {
        savedResult = saveLocalFichaAndEvaluaciones({
          numeroFicha,
          programa,
          evaluaciones: mappedRows,
          replaceExisting,
        })
      }

      const savedFicha = savedResult.ficha
      const savedRows = savedResult.evaluaciones
      const pendingCount = savedRows.filter((r) => r.estado_evaluacion === 'POR EVALUAR').length

      setFichas((prev) => {
        const filtered = prev.filter((f) => String(f.id) !== String(savedFicha.id))
        return [savedFicha, ...filtered]
      })
      setSelectedFichaId(String(savedFicha.id))
      setEvaluaciones(savedRows)
      setSelectedLearnerKey('')
      setSearchQuery('')
      setSelectedCompetency('')
      setOnlyCritical(false)
      setParsedWorkbook(null)
      setShowUploadPanel(false)
      setActiveTab('evaluaciones')

      if (!usedLocalFallback) {
        showToast({
          type: 'success',
          title: saveToCloud
            ? `Ficha ${savedFicha.numero_ficha} sincronizada en Supabase`
            : `Ficha ${savedFicha.numero_ficha} cargada en Modo Local`,
          description: `Se detectaron ${pendingCount} evaluaciones por calificar de ${savedRows.length} registros.`,
        })
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo procesar la ficha',
        description: error.message,
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleLoadSample = () => {
    const sample = createSampleDataset()
    const result = saveLocalFichaAndEvaluaciones({
      numeroFicha: sample.numeroFicha,
      programa: sample.programa,
      evaluaciones: sample.evaluaciones,
      replaceExisting: true,
    })

    setFichas((prev) => {
      const filtered = prev.filter((f) => String(f.id) !== String(result.ficha.id))
      return [result.ficha, ...filtered]
    })
    setSelectedFichaId(String(result.ficha.id))
    setEvaluaciones(result.evaluaciones)
    setSelectedLearnerKey('')
    setSearchQuery('')
    setSelectedCompetency('')
    setOnlyCritical(false)
    setShowUploadPanel(false)
    setActiveTab('evaluaciones')

    showToast({
      type: 'info',
      title: `Ficha de ejemplo ${sample.numeroFicha} cargada`,
      description: 'Incluye aprendices al día, pendientes y 3 casos críticos (>3 competencias).',
    })
  }

  const handleDeleteFicha = async (ficha) => {
    try {
      if (ficha.source === 'cloud') {
        await deleteCloudFicha(ficha.id)
      } else {
        deleteLocalFicha(ficha.id)
      }

      const remaining = fichas.filter((f) => String(f.id) !== String(ficha.id))
      setFichas(remaining)
      setSelectedLearnerKey('')
      setSearchQuery('')
      setSelectedCompetency('')
      setOnlyCritical(false)

      if (remaining.length > 0) {
        setSelectedFichaId(String(remaining[0].id))
        await loadEvaluacionesForFicha(remaining[0])
      } else {
        setSelectedFichaId('')
        setEvaluaciones([])
        setShowUploadPanel(true)
      }

      showToast({
        type: 'success',
        title: `Ficha ${ficha.numero_ficha} eliminada`,
      })
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo eliminar la ficha',
        description: error.message,
      })
    }
  }

  const allLearnersInFicha = useMemo(() => {
    const map = new Map()
    for (const row of evaluaciones) {
      const key = makeLearnerKey(row)
      let entry = map.get(key)
      if (!entry) {
        entry = {
          key,
          documento: row.documento,
          nombre_aprendiz: row.nombre_aprendiz,
          aprobados: 0,
          noAprobados: 0,
          porEvaluar: 0,
          rows: [],
        }
        map.set(key, entry)
      }
      entry.rows.push(row)
      if (row.estado_evaluacion === 'APROBADO') entry.aprobados += 1
      else if (row.estado_evaluacion === 'NO APROBADO') entry.noAprobados += 1
      else entry.porEvaluar += 1
    }

    return Array.from(map.values()).sort((a, b) =>
      a.nombre_aprendiz.localeCompare(b.nombre_aprendiz, 'es')
    )
  }, [evaluaciones])

  const selectedLearner = useMemo(
    () => allLearnersInFicha.find((l) => l.key === selectedLearnerKey) ?? null,
    [allLearnersInFicha, selectedLearnerKey]
  )

  const pendingEvaluaciones = useMemo(
    () => evaluaciones.filter((row) => row.estado_evaluacion === 'POR EVALUAR'),
    [evaluaciones]
  )

  const fichaAnalytics = useMemo(() => {
    const byLearner = new Map()
    const byCompetency = new Map()

    for (const row of pendingEvaluaciones) {
      const learnerKey = makeLearnerKey(row)
      let learner = byLearner.get(learnerKey)
      if (!learner) {
        learner = {
          key: learnerKey,
          documento: row.documento,
          nombre_aprendiz: row.nombre_aprendiz,
          competencies: new Set(),
          items: [],
        }
        byLearner.set(learnerKey, learner)
      }
      learner.competencies.add(row.competencia)
      learner.items.push(row)

      let comp = byCompetency.get(row.competencia)
      if (!comp) {
        comp = {
          name: row.competencia,
          count: 0,
          learners: new Set(),
        }
        byCompetency.set(row.competencia, comp)
      }
      comp.count += 1
      comp.learners.add(learnerKey)
    }

    const learnerCompetencyCounts = new Map()
    const criticalLearners = []

    for (const learner of byLearner.values()) {
      const competencyCount = learner.competencies.size
      learnerCompetencyCounts.set(learner.key, competencyCount)
      if (competencyCount > 3) {
        criticalLearners.push({
          ...learner,
          competencyCount,
        })
      }
    }

    criticalLearners.sort((a, b) => b.competencyCount - a.competencyCount)

    const competencyOptions = Array.from(byCompetency.values())
      .map((c) => ({
        name: c.name,
        count: c.count,
        learnerCount: c.learners.size,
      }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es'))

    return {
      totalLearnersPending: byLearner.size,
      learnerCompetencyCounts,
      criticalLearners,
      competencyOptions,
      topBacklogCompetency: competencyOptions[0] ?? null,
    }
  }, [pendingEvaluaciones])

  const filteredPending = useMemo(() => {
    const query = normalizeText(searchQuery)

    return pendingEvaluaciones.filter((row) => {
      if (selectedCompetency && row.competencia !== selectedCompetency) {
        return false
      }

      if (onlyCritical) {
        const compCount = fichaAnalytics.learnerCompetencyCounts.get(makeLearnerKey(row)) ?? 0
        if (compCount <= 3) return false
      }

      if (query) {
        const matchesName = normalizeText(row.nombre_aprendiz).includes(query)
        const matchesDoc = normalizeText(row.documento).includes(query)
        const matchesComp = normalizeText(row.competencia).includes(query)
        const matchesRa = normalizeText(row.resultado_aprendizaje || '').includes(query)
        if (!matchesName && !matchesDoc && !matchesComp && !matchesRa) {
          return false
        }
      }

      return true
    })
  }, [pendingEvaluaciones, selectedCompetency, onlyCritical, searchQuery, fichaAnalytics])

  const groupedByLearner = useMemo(() => {
    const map = new Map()
    for (const row of filteredPending) {
      const key = makeLearnerKey(row)
      let group = map.get(key)
      if (!group) {
        group = {
          key,
          documento: row.documento,
          nombre_aprendiz: row.nombre_aprendiz,
          competencies: new Set(),
          items: [],
        }
        map.set(key, group)
      }
      group.competencies.add(row.competencia)
      group.items.push(row)
    }

    return Array.from(map.values())
      .map((g) => ({
        ...g,
        competencyCount: g.competencies.size,
      }))
      .sort((a, b) => {
        const countA = fichaAnalytics.learnerCompetencyCounts.get(a.key) ?? a.competencyCount
        const countB = fichaAnalytics.learnerCompetencyCounts.get(b.key) ?? b.competencyCount
        if (countB !== countA) return countB - countA
        return a.nombre_aprendiz.localeCompare(b.nombre_aprendiz, 'es')
      })
  }, [filteredPending, fichaAnalytics])

  const groupedByCompetency = useMemo(() => {
    const map = new Map()
    for (const row of filteredPending) {
      let group = map.get(row.competencia)
      if (!group) {
        group = {
          competencia: row.competencia,
          learners: new Set(),
          items: [],
        }
        map.set(row.competencia, group)
      }
      group.learners.add(makeLearnerKey(row))
      group.items.push(row)
    }

    return Array.from(map.values())
      .map((g) => ({
        competencia: g.competencia,
        learnerCount: g.learners.size,
        items: g.items,
      }))
      .sort(
        (a, b) => b.items.length - a.items.length || a.competencia.localeCompare(b.competencia, 'es')
      )
  }, [filteredPending])

  const handleExport = (scope, format) => {
    try {
      if (scope === 'general') {
        const fileName = exportGeneralFichaReport({
          ficha: activeFicha,
          evaluaciones,
          format,
        })
        showToast({
          type: 'success',
          title: 'Reporte general exportado',
          description: `Se descargó ${fileName} con ${evaluaciones.length} registros de la ficha.`,
        })
        return
      }

      const fileName = exportPendingReport({
        ficha: activeFicha,
        pendingRows: filteredPending,
        format,
      })
      showToast({
        type: 'success',
        title: 'Reporte de pendientes exportado',
        description: `Se descargó ${fileName} con ${filteredPending.length} evaluaciones pendientes.`,
      })
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo exportar el reporte',
        description: error.message,
      })
    }
  }

  const handleExportLearner = (learner, format) => {
    try {
      const fileName = exportIndividualLearnerReport({
        ficha: activeFicha,
        learner,
        format,
      })
      showToast({
        type: 'success',
        title: 'Reporte individual exportado',
        description: `Se descargó ${fileName} para ${learner.nombre_aprendiz}.`,
      })
    } catch (error) {
      showToast({
        type: 'error',
        title: 'No se pudo exportar el reporte del aprendiz',
        description: error.message,
      })
    }
  }

  const handleClearFilters = () => {
    setSearchQuery('')
    setSelectedCompetency('')
    setOnlyCritical(false)
  }

  const renderMainContent = () => {
    if (isLoadingInitial) {
      return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-center shadow-xs">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            Cargando sistema y verificando sesión...
          </p>
        </div>
      )
    }

    if (showGuide) {
      return (
        <GuiaUsuarioView
          effectiveRole={effectiveGuideRole}
          onBack={() => setShowGuide(false)}
          backLabel="Volver"
        />
      )
    }

    // 1. Supabase activo sin sesión iniciada -> Login / Consulta rápida Aprendiz
    if (supabaseConfig.isConfigured && !userSession.isAuthenticated) {
      if (authScreenMode === 'quick-lookup') {
        return (
          <div className="space-y-4">
            <div className="mx-auto flex max-w-3xl justify-end">
              <button
                type="button"
                onClick={() => setAuthScreenMode('login')}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                ← Volver a Iniciar Sesión
              </button>
            </div>
            <AprendizPortalView
              isSupabaseReady={supabaseConfig.isConfigured}
              notify={showToast}
            />
          </div>
        )
      }

      return (
        <AuthLoginView
          isSupabaseReady={supabaseConfig.isConfigured}
          onOpenConfig={() => setShowSetupModal(true)}
          onAuthSuccess={handleAuthSuccess}
          onOpenQuickLookup={() => setAuthScreenMode('quick-lookup')}
          onOpenFullGuide={() => setShowGuide(true)}
          notify={showToast}
        />
      )
    }

    // 2. Rol Aprendiz (o previsualización Vista Aprendiz de Admin) -> Portal Solo Lectura
    if (supabaseConfig.isConfigured && (!isAdminRole || adminPreviewAprendiz)) {
      return (
        <AprendizPortalView
          isSupabaseReady={supabaseConfig.isConfigured}
          initialDocumento={userSession.documento}
          userEmail={userSession.email}
          notify={showToast}
        />
      )
    }

    // 3. Superadmin pestaña Permisos
    if (isSuperadmin && activeTab === 'permisos') {
      return <PermisosManager currentEmail={userSession.email} notify={showToast} />
    }

    // 4. Admin / Superadmin pestaña Cargar Ficha
    if (isAdminRole && activeTab === 'cargar') {
      return (
        <UploadDropzone
          onFileSelected={handleFileSelected}
          onLoadSample={handleLoadSample}
          isParsing={isParsing}
        />
      )
    }

    // 5. Panel Operativo de Evaluaciones (Admin / Superadmin / Modo Local)
    return (
      <>
        {!supabaseConfig.isConfigured && showUploadPanel && (
          <UploadDropzone
            onFileSelected={handleFileSelected}
            onLoadSample={handleLoadSample}
            isParsing={isParsing}
            compact={fichas.length > 0}
          />
        )}

        {activeFicha ? (
          <>
            <MetricsCards
              totalLearnersPending={fichaAnalytics.totalLearnersPending}
              criticalLearnersCount={fichaAnalytics.criticalLearners.length}
              totalPendingEvaluations={pendingEvaluaciones.length}
              totalAllEvaluations={evaluaciones.length}
              topBacklogCompetency={fichaAnalytics.topBacklogCompetency}
              onSelectTopCompetency={(compName) =>
                setSelectedCompetency((prev) => (prev === compName ? '' : compName))
              }
            />

            <CriticalAlertBanner
              criticalLearners={fichaAnalytics.criticalLearners}
              onlyCritical={onlyCritical}
              onToggleOnlyCritical={() => setOnlyCritical((prev) => !prev)}
            />

            <FilterToolbar
              fichas={fichas}
              selectedFichaId={selectedFichaId}
              onSelectFicha={handleSelectFicha}
              onDeleteFicha={handleDeleteFicha}
              onRefreshCloud={() => loadEvaluacionesForFicha(activeFicha)}
              isRefreshing={isLoadingRows}
              learners={allLearnersInFicha}
              selectedLearnerKey={selectedLearnerKey}
              onSelectLearner={(key) => setSelectedLearnerKey(key)}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCompetency={selectedCompetency}
              onSelectCompetency={setSelectedCompetency}
              competencyOptions={fichaAnalytics.competencyOptions}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              filteredCount={filteredPending.length}
              totalPendingCount={pendingEvaluaciones.length}
              totalAllCount={evaluaciones.length}
              onlyCritical={onlyCritical}
              onClearFilters={handleClearFilters}
              onExport={handleExport}
            />

            {isLoadingRows ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-center shadow-xs">
                <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
                <p className="mt-2.5 text-sm font-medium text-slate-600">
                  Consultando evaluaciones de la ficha {activeFicha.numero_ficha}...
                </p>
              </div>
            ) : selectedLearner ? (
              <AprendizResultsView
                learner={selectedLearner}
                ficha={activeFicha}
                onBack={() => setSelectedLearnerKey('')}
                onExportLearner={handleExportLearner}
              />
            ) : pendingEvaluaciones.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-200 bg-white px-6 py-14 text-center shadow-xs">
                <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-600">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h2 className="mt-3 text-base font-bold text-slate-900">
                  ¡Ficha al día! No hay evaluaciones pendientes
                </h2>
                <p className="mt-1 max-w-md text-xs text-slate-600 sm:text-sm">
                  Todos los registros cargados en la ficha {activeFicha.numero_ficha} aparecen
                  evaluados.
                </p>
              </div>
            ) : filteredPending.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
                <div className="rounded-2xl bg-slate-100 p-3 text-slate-500">
                  <FileSearch className="h-7 w-7" />
                </div>
                <h2 className="mt-3 text-base font-bold text-slate-900">
                  Sin coincidencias con los filtros actuales
                </h2>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  Prueba limpiando el buscador o seleccionando otra competencia.
                </p>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Restablecer filtros
                </button>
              </div>
            ) : viewMode === 'detail' ? (
              <PendingDetailView
                rows={filteredPending}
                learnerCompetencyCounts={fichaAnalytics.learnerCompetencyCounts}
              />
            ) : viewMode === 'by-learner' ? (
              <GroupedByLearnerView
                groups={groupedByLearner}
                globalLearnerCompetencyCounts={fichaAnalytics.learnerCompetencyCounts}
              />
            ) : (
              <GroupedByCompetencyView
                groups={groupedByCompetency}
                globalLearnerCompetencyCounts={fichaAnalytics.learnerCompetencyCounts}
              />
            )}
          </>
        ) : (
          isAdminRole && (
            <UploadDropzone
              onFileSelected={handleFileSelected}
              onLoadSample={handleLoadSample}
              isParsing={isParsing}
            />
          )
        )}
      </>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <HeaderBar
        isSupabaseConfigured={supabaseConfig.isConfigured}
        cloudStatus={cloudStatus}
        userSession={userSession}
        isAdminRole={isAdminRole}
        isSuperadmin={isSuperadmin}
        adminPreviewAprendiz={adminPreviewAprendiz}
        onToggleAdminPreview={() => {
          setAdminPreviewAprendiz((prev) => !prev)
          setShowGuide(false)
        }}
        showGuide={showGuide}
        onToggleGuide={() => setShowGuide((prev) => !prev)}
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setActiveTab(tab)
          setShowGuide(false)
        }}
        onOpenSetup={() => setShowSetupModal(true)}
        onSignOut={handleSignOut}
        onOpenLogin={() => {
          setShowGuide(false)
          setAuthScreenMode('login')
        }}
        onToggleUpload={() => setShowUploadPanel((prev) => !prev)}
        showUploadPanel={showUploadPanel}
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 pb-14 sm:px-6 sm:py-6">
        {renderMainContent()}
      </main>

      {parsedWorkbook && (
        <ColumnMapperModal
          key={`${parsedWorkbook.fileName}-${parsedWorkbook.sheets.length}`}
          parsedWorkbook={parsedWorkbook}
          isSupabaseConfigured={supabaseConfig.isConfigured}
          isSaving={isSaving}
          onCancel={() => setParsedWorkbook(null)}
          onConfirm={handleConfirmImport}
        />
      )}

      {showSetupModal && (
        <SupabaseSetupModal
          key={`${supabaseConfig.url}-${supabaseConfig.source}`}
          onClose={() => setShowSetupModal(false)}
          supabaseConfig={supabaseConfig}
          onConfigChanged={handleSupabaseConfigChanged}
          onToast={showToast}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
