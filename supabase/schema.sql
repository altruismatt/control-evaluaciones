-- ============================================================================
-- ControlEvaluaciones - Script SQL Completo (Tablas, Roles, RPC y RLS)
-- ============================================================================
-- Roles soportados en public.perfiles_usuarios:
--   * 'superadmin'    : Acceso total + puede asignar, cambiar y revocar permisos.
--   * 'administrador' : Instructor/Admin; sube fichas, detecta pendientes y exporta.
--   * 'aprendiz'      : Solo lectura básica (consulta sus evaluaciones por documento).
-- ============================================================================

BEGIN;

-- 1. Tabla de Fichas
CREATE TABLE IF NOT EXISTS public.fichas (
  id int8 GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  numero_ficha text NOT NULL UNIQUE,
  programa text NOT NULL DEFAULT '',
  creado_en timestamptz NOT NULL DEFAULT now()
);

-- 2. Tabla de Evaluaciones de Aprendices
CREATE TABLE IF NOT EXISTS public.evaluaciones_aprendices (
  id int8 GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ficha_id int8 NOT NULL REFERENCES public.fichas(id) ON DELETE CASCADE,
  documento text NOT NULL,
  nombre_aprendiz text NOT NULL,
  competencia text NOT NULL,
  resultado_aprendizaje text,
  estado_evaluacion text NOT NULL CHECK (
    estado_evaluacion IN ('POR EVALUAR', 'APROBADO', 'NO APROBADO')
  ),
  fecha_carga timestamptz NOT NULL DEFAULT now()
);

-- Índices para acelerar consultas por ficha, estado, documento y competencia
CREATE INDEX IF NOT EXISTS idx_evaluaciones_ficha_id
  ON public.evaluaciones_aprendices (ficha_id);

CREATE INDEX IF NOT EXISTS idx_evaluaciones_ficha_estado
  ON public.evaluaciones_aprendices (ficha_id, estado_evaluacion);

CREATE INDEX IF NOT EXISTS idx_evaluaciones_documento
  ON public.evaluaciones_aprendices (documento);

CREATE INDEX IF NOT EXISTS idx_evaluaciones_competencia
  ON public.evaluaciones_aprendices (competencia);

-- 3. Tabla de Perfiles y Roles (superadmin, administrador, aprendiz)
CREATE TABLE IF NOT EXISTS public.perfiles_usuarios (
  email text PRIMARY KEY,
  rol text NOT NULL DEFAULT 'aprendiz' CHECK (rol IN ('superadmin', 'administrador', 'aprendiz')),
  nombre text,
  documento text,
  creado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_en timestamptz NOT NULL DEFAULT now()
);

-- Para nombrar tu primer Superadmin desde SQL Editor, ejecuta (cambiando el correo):
--   INSERT INTO public.perfiles_usuarios (email, rol)
--   VALUES ('tu-correo@ejemplo.com', 'superadmin')
--   ON CONFLICT (email) DO UPDATE SET rol = 'superadmin';

-- 4. Funciones auxiliares de verificación de rol (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(
    (
      SELECT p.rol
      FROM public.perfiles_usuarios p
      WHERE lower(p.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      LIMIT 1
    ),
    'aprendiz'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.perfiles_usuarios p
    WHERE lower(p.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND p.rol = 'superadmin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.perfiles_usuarios p
    WHERE lower(p.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND p.rol IN ('superadmin', 'administrador')
  );
$$;

-- Registra automáticamente al usuario autenticado como 'aprendiz' si aún no tiene perfil,
-- conservando intacto cualquier rol previo ('superadmin' o 'administrador').
CREATE OR REPLACE FUNCTION public.registrar_perfil_usuario(
  p_nombre text DEFAULT NULL,
  p_documento text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text;
  v_clean_doc text;
  v_perfil record;
BEGIN
  v_email := lower(trim(coalesce(auth.jwt() ->> 'email', '')));
  IF v_email = '' THEN
    RAISE EXCEPTION 'Usuario no autenticado';
  END IF;

  v_clean_doc := nullif(regexp_replace(coalesce(p_documento, ''), '\D', '', 'g'), '');

  INSERT INTO public.perfiles_usuarios (email, rol, nombre, documento)
  VALUES (v_email, 'aprendiz', nullif(trim(coalesce(p_nombre, '')), ''), v_clean_doc)
  ON CONFLICT (email) DO UPDATE
    SET
      nombre = coalesce(public.perfiles_usuarios.nombre, EXCLUDED.nombre),
      documento = coalesce(public.perfiles_usuarios.documento, EXCLUDED.documento),
      actualizado_en = now();

  SELECT email, rol, nombre, documento, creado_en, actualizado_en
  INTO v_perfil
  FROM public.perfiles_usuarios
  WHERE lower(email) = v_email
  LIMIT 1;

  RETURN jsonb_build_object(
    'email', v_perfil.email,
    'rol', v_perfil.rol,
    'nombre', coalesce(v_perfil.nombre, ''),
    'documento', coalesce(v_perfil.documento, '')
  );
END;
$$;

REVOKE ALL ON FUNCTION public.registrar_perfil_usuario(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.registrar_perfil_usuario(text, text) TO authenticated;

-- 5. Función de SOLO LECTURA para consulta de Aprendiz por documento exacto
CREATE OR REPLACE FUNCTION public.consultar_evaluaciones_aprendiz(
  p_documento text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_doc text;
  v_nombre text;
  v_fichas jsonb;
BEGIN
  v_doc := regexp_replace(coalesce(p_documento, ''), '\D', '', 'g');
  IF char_length(v_doc) < 6 OR char_length(v_doc) > 12 THEN
    RETURN jsonb_build_object('encontrado', false);
  END IF;

  SELECT e.nombre_aprendiz
  INTO v_nombre
  FROM public.evaluaciones_aprendices e
  WHERE regexp_replace(e.documento, '\D', '', 'g') = v_doc
  ORDER BY e.fecha_carga DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('encontrado', false);
  END IF;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'ficha_id', f_data.id,
        'numero_ficha', f_data.numero_ficha,
        'programa', f_data.programa,
        'total', f_data.total,
        'por_evaluar', f_data.por_evaluar,
        'aprobado', f_data.aprobado,
        'no_aprobado', f_data.no_aprobado,
        'evaluaciones', f_data.evaluaciones
      )
      ORDER BY f_data.creado_en DESC
    ),
    '[]'::jsonb
  )
  INTO v_fichas
  FROM (
    SELECT
      f.id,
      f.numero_ficha,
      f.programa,
      f.creado_en,
      count(e.id) AS total,
      count(*) FILTER (WHERE e.estado_evaluacion = 'POR EVALUAR') AS por_evaluar,
      count(*) FILTER (WHERE e.estado_evaluacion = 'APROBADO') AS aprobado,
      count(*) FILTER (WHERE e.estado_evaluacion = 'NO APROBADO') AS no_aprobado,
      jsonb_agg(
        jsonb_build_object(
          'id', e.id,
          'competencia', e.competencia,
          'resultado_aprendizaje', coalesce(e.resultado_aprendizaje, ''),
          'estado_evaluacion', e.estado_evaluacion,
          'fecha_carga', e.fecha_carga
        )
        ORDER BY
          CASE e.estado_evaluacion
            WHEN 'POR EVALUAR' THEN 0
            WHEN 'NO APROBADO' THEN 1
            ELSE 2
          END,
          e.competencia ASC
      ) AS evaluaciones
    FROM public.evaluaciones_aprendices e
    JOIN public.fichas f ON f.id = e.ficha_id
    WHERE regexp_replace(e.documento, '\D', '', 'g') = v_doc
    GROUP BY f.id, f.numero_ficha, f.programa, f.creado_en
  ) f_data;

  RETURN jsonb_build_object(
    'encontrado', true,
    'documento', v_doc,
    'nombre_aprendiz', v_nombre,
    'fichas', v_fichas
  );
END;
$$;

REVOKE ALL ON FUNCTION public.consultar_evaluaciones_aprendiz(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consultar_evaluaciones_aprendiz(text) TO anon, authenticated;

-- 6. Row Level Security (RLS) estricta por rol
ALTER TABLE public.fichas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluaciones_aprendices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfiles_usuarios ENABLE ROW LEVEL SECURITY;

-- Limpiar políticas previas si existían
DROP POLICY IF EXISTS "Permitir lectura de fichas" ON public.fichas;
DROP POLICY IF EXISTS "Permitir insercion y actualizacion de fichas" ON public.fichas;
DROP POLICY IF EXISTS "Permitir lectura de evaluaciones" ON public.evaluaciones_aprendices;
DROP POLICY IF EXISTS "Permitir gestion de evaluaciones" ON public.evaluaciones_aprendices;

-- Tablas operativas: solo Administradores (Instructores) y Superadmin
DROP POLICY IF EXISTS "Admin gestiona fichas" ON public.fichas;
CREATE POLICY "Admin gestiona fichas"
  ON public.fichas
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin gestiona evaluaciones" ON public.evaluaciones_aprendices;
CREATE POLICY "Admin gestiona evaluaciones"
  ON public.evaluaciones_aprendices
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Tabla perfiles_usuarios: cada usuario ve su perfil; solo Superadmin ve y administra todos los roles
DROP POLICY IF EXISTS "Ver propio perfil o superadmin" ON public.perfiles_usuarios;
CREATE POLICY "Ver propio perfil o superadmin"
  ON public.perfiles_usuarios
  FOR SELECT
  TO authenticated
  USING (
    lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    OR public.is_superadmin()
  );

DROP POLICY IF EXISTS "Superadmin inserta perfiles" ON public.perfiles_usuarios;
CREATE POLICY "Superadmin inserta perfiles"
  ON public.perfiles_usuarios
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_superadmin());

DROP POLICY IF EXISTS "Superadmin actualiza permisos" ON public.perfiles_usuarios;
CREATE POLICY "Superadmin actualiza permisos"
  ON public.perfiles_usuarios
  FOR UPDATE
  TO authenticated
  USING (public.is_superadmin())
  WITH CHECK (public.is_superadmin());

DROP POLICY IF EXISTS "Superadmin elimina perfiles" ON public.perfiles_usuarios;
CREATE POLICY "Superadmin elimina perfiles"
  ON public.perfiles_usuarios
  FOR DELETE
  TO authenticated
  USING (public.is_superadmin());

COMMIT;
