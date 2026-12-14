export const ROLE_LABELS = {
  superadmin: {
    title: 'Superadministrador',
    summary:
      'Control total del sistema: gestionas fichas, importas reportes, detectas evaluaciones pendientes, exportas informes y administras los permisos de todos los usuarios.',
    badgeClass: 'border-violet-200 bg-violet-50 text-violet-900',
    permissions: [
      'Subir reportes en Excel (.xlsx/.xls), CSV y PDF con mapeo de columnas',
      'Consultar métricas de pendientes, alertas críticas (>3) y vistas agrupadas',
      'Exportar listados limpios de pendientes en Excel (.xlsx) y CSV',
      'Previsualizar el portal de solo lectura mediante Vista Aprendiz',
      'Asignar, cambiar y revocar roles desde la pestaña Permisos',
    ],
    restrictions: [
      'No puedes quitarte el rol Superadmin si eres el único en el sistema ni eliminar tu propia sesión activa.',
    ],
  },
  administrador: {
    title: 'Administrador (Instructor)',
    summary:
      'Acceso operativo completo para importar reportes de juicios evaluativos, detectar evaluaciones faltantes por ficha, aprendiz o competencia y exportar reportes.',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    permissions: [
      'Subir listados en Excel, CSV o PDF y mapear sus columnas',
      'Identificar automáticamente estados POR EVALUAR, PENDIENTE, SIN EVALUAR o vacíos',
      'Filtrar por ficha, aprendiz, documento, competencia o casos críticos (>3)',
      'Alternar entre Listado, Por Aprendiz y Por Competencia y exportar a Excel/CSV',
      'Previsualizar el portal de solo lectura mediante Vista Aprendiz',
    ],
    restrictions: [
      'No tienes acceso a la pestaña Permisos ni puedes cambiar roles de otros usuarios (exclusivo de Superadmin).',
    ],
  },
  aprendiz: {
    title: 'Aprendiz (Solo lectura)',
    summary:
      'Acceso de consulta personal: revisas qué competencias o resultados tienes pendientes por evaluar, aprobados o no aprobados sin poder modificar ningún registro.',
    badgeClass: 'border-slate-200 bg-slate-100 text-slate-800',
    permissions: [
      'Consultar tus evaluaciones pendientes y aprobadas por número de documento',
      'Ver tu número de ficha, programa de formación y resumen por competencia',
      'Recibir aviso visual si tienes más de 3 competencias pendientes por evaluar',
    ],
    restrictions: [
      'No puedes subir, editar ni eliminar fichas o evaluaciones',
      'No puedes ver los documentos ni registros de otros aprendices',
      'No tienes acceso a exportaciones ni gestión de permisos',
    ],
  },
  visitante: {
    title: 'Acceso por Roles (Sin sesión iniciada)',
    summary:
      'Pantalla de inicio segura: inicia sesión o crea tu cuenta para entrar al panel correspondiente a tu rol.',
    badgeClass: 'border-slate-200 bg-slate-50 text-slate-700',
    permissions: [
      'Iniciar sesión con correo y contraseña para abrir tu panel según tu rol',
      'Crear cuenta nueva (inicia con rol Aprendiz de solo lectura)',
      'Consultar tus evaluaciones pendientes por número de documento en modo solo lectura',
    ],
    restrictions: [
      'Sin iniciar sesión como Administrador o Superadmin no se puede leer ni modificar la base de datos operativa.',
    ],
  },
}

/**
 * Construye las secciones detalladas del manual acordes al rol efectivo del usuario.
 */
export function buildSectionsForRole(effectiveRole) {
  if (effectiveRole === 'visitante') {
    return [
      {
        id: 'login-roles',
        iconName: 'lock',
        title: '1. Cómo funciona el acceso por roles',
        lead: 'Al iniciar sesión, la aplicación verifica tu perfil en Supabase y abre automáticamente la vista autorizada para tu cuenta.',
        steps: [
          'Superadministrador: accede a todo el panel de evaluaciones y a la pestaña Permisos para otorgar o cambiar roles.',
          'Administrador (Instructor): importa listados Excel/CSV/PDF, detecta evaluaciones faltantes y exporta reportes.',
          'Aprendiz: consulta únicamente sus propias evaluaciones en modo solo lectura.',
        ],
        tips: [
          'Si te registras en "Crear cuenta", tu usuario nace automáticamente como Aprendiz, salvo que el Superadministrador ya haya pre-autorizado tu correo como Administrador o Superadmin.',
        ],
      },
      {
        id: 'consulta-aprendiz-publica',
        iconName: 'eye',
        title: '2. Consulta rápida de Aprendiz',
        lead: 'Permite revisar tus evaluaciones pendientes sin permisos de edición.',
        steps: [
          'Pulsa "Soy aprendiz y quiero consultar solo con mi documento" debajo del formulario.',
          'Escribe tu número de documento (6 a 12 dígitos) y toca "Consultar evaluaciones".',
          'Verás tus fichas registradas, cuántas competencias te faltan por evaluar y el detalle de cada juicio.',
        ],
        tips: [
          'Por privacidad, la consulta solo devuelve información cuando el documento coincide exactamente y nunca muestra otros aprendices.',
        ],
      },
    ]
  }

  if (effectiveRole === 'aprendiz') {
    return [
      {
        id: 'consultar-evaluaciones',
        iconName: 'eye',
        title: '1. Cómo consultar tus evaluaciones pendientes',
        lead: 'Tu pantalla muestra únicamente tus registros académicos en modo de solo lectura.',
        steps: [
          'En "Número de Documento", escribe tu cédula o tarjeta de identidad sin puntos ni espacios (6 a 12 dígitos). Si tu correo ya tiene el documento vinculado, la consulta se cargará sola al entrar.',
          'Pulsa "Consultar evaluaciones" para ver el resumen actualizado desde Supabase.',
          'Revisa primero las tarjetas superiores: cuántas evaluaciones tienes "POR EVALUAR", "APROBADO" y "NO APROBADO".',
        ],
        tips: [
          'Si usas el celular, el campo de documento abre automáticamente el teclado numérico.',
        ],
      },
      {
        id: 'significado-estados',
        iconName: 'list',
        title: '2. Qué significa cada estado',
        lead: 'Cada fila corresponde a una competencia o resultado de aprendizaje reportado en tu ficha.',
        steps: [
          'POR EVALUAR (ámbar/rojo): evaluación pendiente o sin juicio registrado; comunícate con tu instructor si ya entregaste la evidencia.',
          'APROBADO (verde): competencia o resultado aprobado.',
          'NO APROBADO (rojo): juicio registrado como no aprobado.',
        ],
        tips: [
          'Si tienes más de 3 competencias pendientes en una ficha, verás un aviso prioritario para que gestiones tus evidencias a tiempo.',
        ],
      },
      {
        id: 'privacidad-aprendiz',
        iconName: 'lock',
        title: '3. Seguridad y privacidad de tu cuenta',
        lead: 'Tu rol tiene bloqueado cualquier cambio en la base de datos.',
        steps: [
          'No puedes subir archivos, modificar juicios ni eliminar fichas.',
          'No es posible consultar los documentos ni evaluaciones de otros aprendices.',
          'Cuando termines en un computador compartido, pulsa "Salir" arriba a la derecha.',
        ],
        tips: [],
      },
    ]
  }

  const sections = [
    {
      id: 'cargar-listados',
      iconName: 'fileUp',
      title: '1. Carga e importación de listados (Excel, CSV y PDF)',
      lead: 'Sube el reporte de juicios evaluativos desde la pestaña "Cargar Ficha" o desde "Subir Listado".',
      steps: [
        'Arrastra o selecciona un archivo .xlsx, .xls, .csv o .pdf (también puedes probar con "Cargar ficha de ejemplo").',
        'En el modal de Mapeo de Columnas, confirma el Número de Ficha y Programa de Formación.',
        'Verifica que estén mapeadas las columnas Documento, Nombre del Aprendiz, Competencia / Evaluación y Juicio o Estado.',
        'La aplicación detecta automáticamente como "POR EVALUAR" cualquier fila con "POR EVALUAR", "PENDIENTE", "SIN EVALUAR" o celda vacía.',
      ],
      tips: [
        'Si tu archivo tiene encabezados en filas más abajo, ajusta "Fila de encabezados en el archivo" y la vista previa se actualizará al instante.',
      ],
    },
    {
      id: 'deteccion-filtros',
      iconName: 'list',
      title: '2. Panel de Detección, Vistas Agrupadas y Alertas Críticas',
      lead: 'Analiza los pendientes desde tres perspectivas y detecta aprendices en riesgo.',
      steps: [
        'Usa las tarjetas superiores para ver el total de aprendices con pendientes, total de evaluaciones por calificar y la competencia con más atrasos.',
        'Cuando hay aprendices con más de 3 competencias pendientes, aparece la Alerta Crítica con un botón rápido para filtrarlos.',
        'Filtra por Ficha, buscador instantáneo (nombre, documento o competencia) o competencia específica.',
        'Cambia entre "Listado" (tarjetas en móvil / tabla en PC), "Por Aprendiz" y "Por Competencia".',
      ],
      tips: [
        'Desde "Vista Aprendiz" en la barra superior puedes previsualizar exactamente cómo ve un aprendiz su portal de solo lectura.',
      ],
    },
    {
      id: 'exportar-reportes',
      iconName: 'spreadsheet',
      title: '3. Exportación de Pendientes a Excel y CSV',
      lead: 'Descarga reportes limpios únicamente con las evaluaciones que faltan por calificar.',
      steps: [
        'Aplica los filtros que necesites (o deja toda la ficha) y pulsa "Exportar Pendientes".',
        'Elige "Exportar a Excel (.xlsx)" para obtener dos hojas: Detalle de Pendientes y Resumen por Aprendiz (con nivel de alerta crítico).',
        'O elige "Exportar a CSV (.csv)" en formato UTF-8 listo para abrir en Excel.',
      ],
      tips: [],
    },
  ]

  if (effectiveRole === 'superadmin') {
    sections.push({
      id: 'permisos-superadmin',
      iconName: 'shield',
      title: '4. Gestión de Permisos y Roles (Exclusivo Superadmin)',
      lead: 'Controla quién puede administrar fichas y quién entra solo a consultar.',
      steps: [
        'Abre la pestaña "Permisos" en la barra superior.',
        'Para autorizar a un instructor antes de que cree su cuenta, escribe su correo, selecciona el rol "Administrador (Instructor)" y pulsa "Guardar permiso".',
        'Puedes cambiar el rol de cualquier usuario entre Aprendiz, Administrador y Superadmin en cualquier momento.',
      ],
      tips: [
        'Por seguridad, el sistema impide que el único Superadmin se quite su propio rol o elimine su sesión activa.',
      ],
    })
  }

  return sections
}
