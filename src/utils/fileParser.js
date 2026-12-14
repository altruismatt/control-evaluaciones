import * as XLSX from 'xlsx'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import {
  buildTablePreviewFromMatrix,
  cleanCellValue,
  detectHeaderRowIndex,
  extractFileMetadata,
  normalizeText,
} from './evaluationNormalizer'

function decodeCsvBuffer(buffer) {
  try {
    const utf8 = new TextDecoder('utf-8', { fatal: true }).decode(buffer)
    return utf8.replace(/^\uFEFF/, '')
  } catch {
    return new TextDecoder('windows-1252').decode(buffer)
  }
}

function expandVerticalMerges(worksheet) {
  const merges = worksheet['!merges']
  if (!Array.isArray(merges) || merges.length === 0) return

  for (const merge of merges) {
    const { s, e } = merge
    // Solo expandir fusiones verticales razonables dentro de columnas de datos
    if (s.c !== e.c || e.r <= s.r || e.r - s.r > 40) continue
    const masterRef = XLSX.utils.encode_cell({ r: s.r, c: s.c })
    const masterCell = worksheet[masterRef]
    if (!masterCell || masterCell.v == null || cleanCellValue(masterCell.v) === '') continue

    for (let r = s.r + 1; r <= e.r; r += 1) {
      const targetRef = XLSX.utils.encode_cell({ r, c: s.c })
      if (!worksheet[targetRef] || cleanCellValue(worksheet[targetRef].v) === '') {
        worksheet[targetRef] = { ...masterCell }
      }
    }
  }
}

function sheetToRawMatrix(worksheet) {
  expandVerticalMerges(worksheet)
  const matrix = XLSX.utils.sheet_to_json(worksheet, {
    header: 1,
    defval: '',
    raw: false,
  })
  return matrix.filter(
    (row) => Array.isArray(row) && row.some((cell) => cleanCellValue(cell) !== '')
  )
}

function buildParsedSheet(name, rawRows) {
  const metadata = extractFileMetadata(rawRows)
  const headerRowIndex = detectHeaderRowIndex(rawRows)
  const preview = buildTablePreviewFromMatrix(rawRows, headerRowIndex)
  return {
    name,
    rawRows,
    metadata,
    headerRowIndex,
    preview,
  }
}

export async function parseSpreadsheetFile(file) {
  const buffer = await file.arrayBuffer()
  const lowerName = file.name.toLowerCase()
  const isCsv = lowerName.endsWith('.csv') || lowerName.endsWith('.tsv')

  let workbook
  if (isCsv) {
    const text = decodeCsvBuffer(buffer)
    workbook = XLSX.read(text, { type: 'string', cellDates: true })
  } else {
    workbook = XLSX.read(buffer, { type: 'array', cellDates: true })
  }

  const parsedSheets = []
  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName]
    if (!worksheet) continue
    const rawRows = sheetToRawMatrix(worksheet)
    if (rawRows.length === 0) continue
    parsedSheets.push(buildParsedSheet(sheetName, rawRows))
  }

  if (parsedSheets.length === 0) {
    throw new Error('El archivo no contiene filas con datos legibles.')
  }

  // Elegir por defecto la hoja con más columnas mapeadas automáticamente
  let bestSheet = parsedSheets[0]
  let bestMappedCount = -1
  for (const sheet of parsedSheets) {
    const mappedCount = Object.values(sheet.preview.mapping).filter((v) => v !== null).length
    if (mappedCount > bestMappedCount) {
      bestMappedCount = mappedCount
      bestSheet = sheet
    }
  }

  return {
    fileName: file.name,
    fileType: isCsv ? 'csv' : 'excel',
    sheets: parsedSheets,
    defaultSheetName: bestSheet.name,
  }
}

function groupPdfItemsIntoLines(items) {
  const cleanItems = items
    .filter((item) => item.str && item.str.trim() !== '')
    .map((item) => ({
      str: item.str,
      x: item.transform[4],
      y: item.transform[5],
      width: item.width || item.str.length * 4.5,
      height: Math.abs(item.transform[3]) || item.height || 10,
    }))

  // Ordenar de arriba hacia abajo (y mayor primero) y de izquierda a derecha
  cleanItems.sort((a, b) => {
    if (Math.abs(a.y - b.y) > 3.5) return b.y - a.y
    return a.x - b.x
  })

  const lines = []
  for (const item of cleanItems) {
    const lastLine = lines[lines.length - 1]
    if (lastLine && Math.abs(lastLine.y - item.y) <= 3.5) {
      lastLine.items.push(item)
    } else {
      lines.push({ y: item.y, items: [item] })
    }
  }

  // Fusionar fragmentos dentro de una misma celda en cada línea
  return lines.map((line) => {
    line.items.sort((a, b) => a.x - b.x)
    const tokens = []
    for (const item of line.items) {
      const prev = tokens[tokens.length - 1]
      const gapThreshold = Math.max(5, item.height * 0.85)
      if (prev && item.x - prev.xEnd <= gapThreshold) {
        const needsSpace = !prev.text.endsWith(' ') && !item.str.startsWith(' ') && item.x - prev.xEnd > 1.2
        prev.text = `${prev.text}${needsSpace ? ' ' : ''}${item.str}`.replace(/\s+/g, ' ').trim()
        prev.xEnd = Math.max(prev.xEnd, item.x + item.width)
      } else {
        tokens.push({
          text: item.str.trim(),
          x: item.x,
          xEnd: item.x + item.width,
        })
      }
    }
    return tokens.filter((t) => t.text !== '')
  })
}

function findPdfHeaderTokens(lines) {
  const limit = Math.min(lines.length, 35)
  let bestIndex = -1
  let bestScore = -1

  for (let i = 0; i < limit; i += 1) {
    const tokens = lines[i]
    if (!tokens || tokens.length < 3) continue
    const rowText = tokens.map((t) => normalizeText(t.text)).join(' | ')
    let score = 0
    if (rowText.includes('documento') || rowText.includes('identificacion') || rowText.includes('cedula')) score += 4
    if (rowText.includes('aprendiz') || rowText.includes('nombre')) score += 4
    if (rowText.includes('competencia') || rowText.includes('resultado')) score += 4
    if (rowText.includes('juicio') || rowText.includes('estado') || rowText.includes('evalua')) score += 4

    if (score > bestScore) {
      bestScore = score
      bestIndex = i
    }
  }

  if (bestScore >= 8) {
    return { index: bestIndex, tokens: lines[bestIndex] }
  }
  return null
}

function inferColumnAnchorsFromLines(lines) {
  const anchors = []
  for (const tokens of lines) {
    if (tokens.length < 3) continue
    for (const token of tokens) {
      const existing = anchors.find((a) => Math.abs(a - token.x) <= 18)
      if (!existing) {
        anchors.push(token.x)
      }
    }
  }
  return anchors.sort((a, b) => a - b)
}

function mapTokensToColumns(tokens, columnStarts) {
  const row = new Array(columnStarts.length).fill('')
  for (const token of tokens) {
    let bestCol = 0
    let bestDist = Infinity
    for (let c = 0; c < columnStarts.length; c += 1) {
      const dist = Math.abs(token.x - columnStarts[c])
      if (dist < bestDist) {
        bestDist = dist
        bestCol = c
      }
    }
    row[bestCol] = row[bestCol] ? `${row[bestCol]} ${token.text}`.trim() : token.text
  }
  return row
}

export async function parsePdfFile(file) {
  const pdfjsLib = await import('pdfjs-dist')
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
  const buffer = await file.arrayBuffer()
  const loadingTask = pdfjsLib.getDocument({ data: buffer, verbosity: 0 })
  const pdf = await loadingTask.promise

  const allLines = []
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum)
    const content = await page.getTextContent()
    const pageLines = groupPdfItemsIntoLines(content.items)
    allLines.push(...pageLines)
  }

  if (allLines.length === 0) {
    throw new Error('No se encontró texto legible en el archivo PDF (puede ser un PDF escaneado como imagen).')
  }

  const headerInfo = findPdfHeaderTokens(allLines)
  const columnStarts = headerInfo
    ? headerInfo.tokens.map((t) => t.x)
    : inferColumnAnchorsFromLines(allLines)

  if (columnStarts.length === 0) {
    // Fallback simple si no hay tabla alineada
    const rawRows = allLines.map((line) => line.map((t) => t.text))
    return {
      fileName: file.name,
      fileType: 'pdf',
      sheets: [buildParsedSheet('Documento PDF', rawRows)],
      defaultSheetName: 'Documento PDF',
    }
  }

  const headerSignature = headerInfo
    ? headerInfo.tokens.map((t) => normalizeText(t.text)).join('|')
    : ''

  const rawRows = []
  for (let i = 0; i < allLines.length; i += 1) {
    const lineTokens = allLines[i]
    if (!lineTokens || lineTokens.length === 0) continue

    // Ignorar pies de página comunes
    const fullLineText = normalizeText(lineTokens.map((t) => t.text).join(' '))
    if (/^pagina\s+\d+(\s+de\s+\d+)?$/.test(fullLineText)) continue

    // Si las líneas están antes del encabezado detectado, conservar texto plano para metadata
    if (headerInfo && i < headerInfo.index) {
      rawRows.push(lineTokens.map((t) => t.text))
      continue
    }

    const mappedRow = mapTokensToColumns(lineTokens, columnStarts)

    // Evitar repetir encabezados de páginas siguientes
    if (headerInfo && i > headerInfo.index) {
      const rowSig = mappedRow.map((cell) => normalizeText(cell)).filter(Boolean).join('|')
      if (rowSig === headerSignature) continue
    }

    rawRows.push(mappedRow)
  }

  return {
    fileName: file.name,
    fileType: 'pdf',
    sheets: [buildParsedSheet('Documento PDF', rawRows)],
    defaultSheetName: 'Documento PDF',
  }
}

export async function parseEvaluationFile(file) {
  if (!file) throw new Error('No se seleccionó ningún archivo.')
  const lowerName = file.name.toLowerCase()

  if (lowerName.endsWith('.pdf')) {
    return parsePdfFile(file)
  }

  if (
    lowerName.endsWith('.xlsx') ||
    lowerName.endsWith('.xls') ||
    lowerName.endsWith('.csv') ||
    lowerName.endsWith('.tsv')
  ) {
    return parseSpreadsheetFile(file)
  }

  throw new Error('Formato no compatible. Sube un archivo Excel (.xlsx, .xls), CSV o PDF.')
}
