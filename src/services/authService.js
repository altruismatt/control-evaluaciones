import { getSupabaseClient } from '../lib/supabase'

function requireClient() {
  const client = getSupabaseClient()
  if (!client) {
    const err = new Error(
      'Supabase no está configurado. Configura tus credenciales para continuar.'
    )
    err.code = 'SUPABASE_NOT_CONFIGURED'
    throw err
  }
  return client
}

function mapAuthOrRoleError(error, fallbackMessage) {
  if (!error) return new Error(fallbackMessage)
  if (
    error.code === 'PGRST202' ||
    error.code === '42883' ||
    error.code === '42P01' ||
    String(error.message).includes('does not exist')
  ) {
    return new Error(
      'Falta ejecutar el Script SQL actualizado (supabase/schema.sql) en tu nuevo proyecto de Supabase.'
    )
  }
  return new Error(error.message || fallbackMessage)
}

export async function getCurrentUserSession() {
  const supabase = getSupabaseClient()
  if (!supabase) {
    return {
      isAuthenticated: false,
      email: '',
      rol: '',
      nombre: '',
      documento: '',
    }
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
  if (sessionError || !sessionData?.session?.user) {
    return {
      isAuthenticated: false,
      email: '',
      rol: '',
      nombre: '',
      documento: '',
    }
  }

  const user = sessionData.session.user
  const metadata = user.user_metadata || {}

  const { data: profile, error: rpcError } = await supabase.rpc(
    'registrar_perfil_usuario',
    {
      p_nombre: metadata.nombre || null,
      p_documento: metadata.documento || null,
    }
  )

  if (rpcError) {
    throw mapAuthOrRoleError(rpcError, 'No se pudo verificar el rol del usuario.')
  }

  return {
    isAuthenticated: true,
    email: profile?.email || user.email || '',
    rol: profile?.rol || 'aprendiz',
    nombre: profile?.nombre || '',
    documento: profile?.documento || '',
  }
}

export async function signInUser(email, password) {
  const supabase = requireClient()
  const cleanEmail = String(email ?? '').trim().toLowerCase()

  if (!cleanEmail || !password) {
    throw new Error('Ingresa tu correo y contraseña.')
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  })

  if (error) {
    if (String(error.message).toLowerCase().includes('invalid login credentials')) {
      throw new Error('Correo o contraseña incorrectos.')
    }
    if (String(error.message).toLowerCase().includes('email not confirmed')) {
      throw new Error(
        'Tu correo aún no está confirmado. Revisa tu bandeja o confirma el usuario en Supabase.'
      )
    }
    throw new Error(error.message || 'No se pudo iniciar sesión.')
  }

  const metadata = data.user?.user_metadata || {}
  const { data: profile, error: rpcError } = await supabase.rpc(
    'registrar_perfil_usuario',
    {
      p_nombre: metadata.nombre || null,
      p_documento: metadata.documento || null,
    }
  )

  if (rpcError) {
    throw mapAuthOrRoleError(rpcError, 'No se pudo verificar el rol del usuario.')
  }

  return {
    isAuthenticated: true,
    email: profile?.email || data.user?.email || cleanEmail,
    rol: profile?.rol || 'aprendiz',
    nombre: profile?.nombre || '',
    documento: profile?.documento || '',
  }
}

export async function signUpUser({ email, password, nombre = '', documento = '' }) {
  const supabase = requireClient()
  const cleanEmail = String(email ?? '').trim().toLowerCase()
  const cleanNombre = String(nombre ?? '').trim()
  const cleanDoc = String(documento ?? '').replace(/\D/g, '')

  if (!cleanEmail || !password || password.length < 6) {
    throw new Error('Ingresa un correo válido y una contraseña de al menos 6 caracteres.')
  }

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        nombre: cleanNombre || null,
        documento: cleanDoc || null,
      },
    },
  })

  if (error) {
    throw new Error(error.message || 'No se pudo crear la cuenta.')
  }

  if (!data.session) {
    return {
      needsEmailConfirmation: true,
      email: cleanEmail,
    }
  }

  const { data: profile, error: rpcError } = await supabase.rpc(
    'registrar_perfil_usuario',
    {
      p_nombre: cleanNombre || null,
      p_documento: cleanDoc || null,
    }
  )

  if (rpcError) {
    throw mapAuthOrRoleError(
      rpcError,
      'Cuenta creada, pero falta ejecutar el Script SQL actualizado en Supabase.'
    )
  }

  return {
    needsEmailConfirmation: false,
    profile: {
      isAuthenticated: true,
      email: profile?.email || cleanEmail,
      rol: profile?.rol || 'aprendiz',
      nombre: profile?.nombre || cleanNombre,
      documento: profile?.documento || cleanDoc,
    },
  }
}

export async function signOutUser() {
  const supabase = getSupabaseClient()
  if (!supabase) return
  await supabase.auth.signOut()
}

export async function fetchPerfilesUsuarios() {
  const supabase = requireClient()
  const { data, error } = await supabase
    .from('perfiles_usuarios')
    .select('email, rol, nombre, documento, creado_en, actualizado_en')
    .order('creado_en', { ascending: false })

  if (error) throw mapAuthOrRoleError(error, 'Error al cargar la lista de permisos.')
  return data ?? []
}

export async function upsertPerfilUsuario({ email, rol, nombre = '', documento = '' }) {
  const supabase = requireClient()
  const cleanEmail = String(email ?? '').trim().toLowerCase()
  const validRoles = new Set(['superadmin', 'administrador', 'aprendiz'])

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Ingresa un correo electrónico válido.')
  }
  if (!validRoles.has(rol)) {
    throw new Error('Selecciona un rol válido.')
  }

  const cleanDoc = String(documento ?? '').replace(/\D/g, '')
  const payload = {
    email: cleanEmail,
    rol,
    nombre: String(nombre ?? '').trim() || null,
    documento: cleanDoc || null,
    actualizado_en: new Date().toISOString(),
  }

  const { data, error } = await supabase
    .from('perfiles_usuarios')
    .upsert(payload, { onConflict: 'email' })
    .select('email, rol, nombre, documento, creado_en, actualizado_en')
    .single()

  if (error) throw mapAuthOrRoleError(error, 'Error al guardar el permiso del usuario.')
  return data
}

export async function updatePerfilRol(email, rol) {
  const supabase = requireClient()
  const cleanEmail = String(email ?? '').trim().toLowerCase()
  const { data, error } = await supabase
    .from('perfiles_usuarios')
    .update({ rol, actualizado_en: new Date().toISOString() })
    .eq('email', cleanEmail)
    .select('email, rol, nombre, documento, creado_en, actualizado_en')
    .single()

  if (error) throw mapAuthOrRoleError(error, 'Error al actualizar el rol.')
  return data
}

export async function deletePerfilUsuario(email) {
  const supabase = requireClient()
  const cleanEmail = String(email ?? '').trim().toLowerCase()
  const { error } = await supabase.from('perfiles_usuarios').delete().eq('email', cleanEmail)
  if (error) throw mapAuthOrRoleError(error, 'Error al eliminar el permiso del usuario.')
}

export async function consultarEvaluacionesAprendiz(documento) {
  const supabase = requireClient()
  const cleanDoc = String(documento ?? '').replace(/\D/g, '')

  if (!/^\d{6,12}$/.test(cleanDoc)) {
    throw new Error('Ingresa un número de documento válido (entre 6 y 12 dígitos).')
  }

  const { data, error } = await supabase.rpc('consultar_evaluaciones_aprendiz', {
    p_documento: cleanDoc,
  })

  if (error) {
    throw mapAuthOrRoleError(
      error,
      'Falta actualizar el Script SQL en Supabase para habilitar la consulta de aprendiz.'
    )
  }

  return data
}
