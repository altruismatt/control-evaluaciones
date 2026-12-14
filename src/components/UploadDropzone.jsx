import { useRef, useState } from 'react'
import { FileSpreadsheet, FileText, Loader2, Sparkles, UploadCloud } from 'lucide-react'

const ACCEPTED_EXTENSIONS = '.xlsx,.xls,.csv,.tsv,.pdf'

export function UploadDropzone({ onFileSelected, onLoadSample, isParsing, compact = false }) {
  const inputRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)

  const handleFiles = (files) => {
    const file = files?.[0]
    if (file && !isParsing) {
      onFileSelected(file)
    }
  }

  const handleDrop = (event) => {
    event.preventDefault()
    event.stopPropagation()
    setIsDragging(false)
    handleFiles(event.dataTransfer?.files)
  }

  const handleDragOver = (event) => {
    event.preventDefault()
    event.stopPropagation()
    if (!isDragging) setIsDragging(true)
  }

  const handleDragLeave = (event) => {
    event.preventDefault()
    event.stopPropagation()
    setIsDragging(false)
  }

  const handleInputChange = (event) => {
    handleFiles(event.target.files)
    event.target.value = ''
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-all ${
          compact ? 'px-4 py-6 sm:py-8' : 'px-5 py-8 sm:py-12'
        } ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50/70'
            : 'border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-indigo-50/30'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_EXTENSIONS}
          onChange={handleInputChange}
          className="sr-only"
          id="evaluation-file-input"
        />

        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
          {isParsing ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <UploadCloud className="h-6 w-6" />
          )}
        </div>

        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
          {isParsing
            ? 'Procesando archivo y detectando columnas...'
            : 'Sube el reporte de juicios evaluativos'}
        </h2>
        <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-600 sm:text-sm">
          Arrastra y suelta aquí tu archivo o selecciónalo desde tu dispositivo. Detectamos
          automáticamente filas con estado{' '}
          <span className="font-semibold text-amber-700">POR EVALUAR</span>,{' '}
          <span className="font-semibold text-amber-700">PENDIENTE</span>,{' '}
          <span className="font-semibold text-amber-700">SIN EVALUAR</span> o celdas vacías.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <label
            htmlFor="evaluation-file-input"
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition-colors hover:bg-indigo-700"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Seleccionar Excel, CSV o PDF
          </label>

          {onLoadSample && (
            <button
              type="button"
              onClick={onLoadSample}
              disabled={isParsing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-indigo-600" />
              Cargar ficha de ejemplo
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 ring-1 ring-slate-200">
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            Excel (.xlsx / .xls)
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 ring-1 ring-slate-200">
            <FileSpreadsheet className="h-3.5 w-3.5 text-sky-600" />
            CSV / TSV
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 ring-1 ring-slate-200">
            <FileText className="h-3.5 w-3.5 text-rose-600" />
            PDF Tabular
          </span>
        </div>
      </div>
    </section>
  )
}
