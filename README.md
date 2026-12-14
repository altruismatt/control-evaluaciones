# ControlEvaluaciones — Detección de Falta de Evaluaciones

Aplicación web responsiva (Mobile-First) para detectar evaluaciones pendientes (`POR EVALUAR`, `PENDIENTE`, `SIN EVALUAR` o celdas vacías) a partir de reportes en Excel (`.xlsx`, `.xls`), CSV o PDF, con historial en la nube usando **Supabase** o almacenamiento local en navegador (**Modo Local**).

## Stack Tecnológico
- **React + Vite + Tailwind CSS + Lucide Icons**
- **SheetJS (`xlsx`)**: lectura de archivos Excel/CSV y exportación de reportes limpios en `.xlsx` y `.csv`
- **PDF.js (`pdfjs-dist`)**: lectura tabular de listados en PDF
- **Supabase (`@supabase/supabase-js`)**: persistencia de fichas y evaluaciones en la nube

## Configuración de Supabase (Proyecto Independiente)

Para mantener esta aplicación totalmente separada de cualquier otra base de datos que ya tengas en Supabase:

1. Crea un **proyecto nuevo** en [Supabase](https://supabase.com/dashboard) (tendrá su propia base PostgreSQL, URL y clave independientes).
2. Ejecuta el script SQL ubicado en [`supabase/schema.sql`](supabase/schema.sql) dentro del **SQL Editor** de ese nuevo proyecto para crear las tablas `fichas` y `evaluaciones_aprendices`.
3. Conéctalo de cualquiera de estas dos formas:
   - **Desde la propia aplicación:** haz clic en el botón **Modo Local** (arriba a la derecha), pega el **Project URL** y la **Anon / Publishable Key** del proyecto nuevo y pulsa **Conectar esta base de datos**.
   - **Mediante archivo `.env.local`:** copia `.env.example` como `.env.local` y completa tus credenciales:
     ```env
     VITE_SUPABASE_URL=https://tu-nuevo-proyecto.supabase.co
     VITE_SUPABASE_ANON_KEY=tu-clave-anon-del-nuevo-proyecto
     ```

Si no configuras ninguna conexión, la aplicación funciona automáticamente en **Modo Local** guardando los listados en el navegador.

## Ejecución en Desarrollo

```bash
npm install
npm run dev
```

## Compilación para Producción

```bash
npm run lint
npm run build
```
