export interface ProgressRekapPdfRow {
  fullName: string
  userName: string
  bidang: string
  target: number
  progress: number
  sisa: number
  persentase: number
}

export interface ProgressRekapPdfOptions {
  title: string
  subtitle: string
  summary: {
    totalPegawai: number
    totalTarget: number
    totalProgress: number
    totalSisa: number
    totalPersentase: number
  }
  rows: ProgressRekapPdfRow[]
  filename: string
}

function sanitizePdfText(input: string): string {
  return String(input ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
}

function truncateText(text: string, maxChars: number): string {
  const clean = String(text ?? '').trim()
  if (clean.length <= maxChars) return clean
  return `${clean.slice(0, Math.max(0, maxChars - 3))}...`
}

function approxNumericWidth(text: string, fontSize: number): number {
  let w = 0
  for (const ch of text) {
    if (ch === '.' || ch === ',') w += 0.278 * fontSize
    else if (ch === '%') w += 0.889 * fontSize
    else if (ch === ' ') w += 0.278 * fontSize
    else w += 0.556 * fontSize
  }
  return w
}

export function buildProgressRekapPdf(options: ProgressRekapPdfOptions): Uint8Array {
  const pageWidth = 595
  const pageHeight = 842
  const margin = 36
  const usableWidth = pageWidth - margin * 2 // 523
  const rowHeight = 18
  const headerHeight = 22

  const cols = [
    { key: 'no', label: 'No', width: 28, align: 'left' as const, maxChars: 4 },
    { key: 'fullName', label: 'Nama Pegawai', width: 165, align: 'left' as const, maxChars: 31 },
    { key: 'userName', label: 'Username', width: 95, align: 'left' as const, maxChars: 18 },
    { key: 'bidang', label: 'Bidang', width: 75, align: 'left' as const, maxChars: 14 },
    { key: 'target', label: 'Target', width: 40, align: 'right' as const, maxChars: 8 },
    { key: 'progress', label: 'Progress', width: 45, align: 'right' as const, maxChars: 8 },
    { key: 'sisa', label: 'Sisa', width: 35, align: 'right' as const, maxChars: 8 },
    { key: 'persentase', label: 'Persen', width: 40, align: 'right' as const, maxChars: 8 },
  ]

  const pages: string[] = []
  let cmds: string[] = []
  let y = pageHeight - margin

  const drawText = (x: number, yPos: number, text: string, size = 9, bold = false, rgb = '0.06 0.09 0.16') => {
    const font = bold ? 'F2' : 'F1'
    cmds.push(`BT /${font} ${size} Tf ${rgb} rg ${x.toFixed(2)} ${yPos.toFixed(2)} Td (${sanitizePdfText(text)}) Tj ET`)
  }

  const drawRect = (x: number, yBottom: number, w: number, h: number, fillRgb?: string, strokeRgb?: string) => {
    if (fillRgb && strokeRgb) {
      cmds.push(`${fillRgb} rg ${strokeRgb} RG 0.5 w ${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re B`)
    } else if (fillRgb) {
      cmds.push(`${fillRgb} rg ${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`)
    } else if (strokeRgb) {
      cmds.push(`${strokeRgb} RG 0.5 w ${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`)
    }
  }

  const drawTableHeader = () => {
    const topY = y
    drawRect(margin, topY - headerHeight, usableWidth, headerHeight, '0.93 0.96 0.99', '0.80 0.85 0.90')
    let x = margin
    for (const col of cols) {
      const textY = topY - 14
      if (col.align === 'right') {
        const tw = approxNumericWidth(col.label, 8.5)
        drawText(x + col.width - 5 - tw, textY, col.label, 8.5, true, '0.18 0.24 0.33')
      } else {
        drawText(x + 5, textY, col.label, 8.5, true, '0.18 0.24 0.33')
      }
      x += col.width
    }
    y -= headerHeight
  }

  const startNewPage = (isFirst: boolean) => {
    if (!isFirst) {
      pages.push(cmds.join('\n'))
      cmds = []
    }
    y = pageHeight - margin

    if (isFirst) {
      drawText(margin, y - 12, options.title, 13, true, '0.06 0.09 0.16')
      y -= 18
      drawText(margin, y - 10, options.subtitle, 8.5, false, '0.39 0.45 0.55')
      y -= 14
      const printedAt = `Dicetak: ${new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })}`
      drawText(margin, y - 10, printedAt, 8, false, '0.39 0.45 0.55')
      y -= 18

      const s = options.summary
      const summaryBoxH = 26
      drawRect(margin, y - summaryBoxH, usableWidth, summaryBoxH, '0.97 0.98 0.99', '0.85 0.89 0.93')
      const summaryText = `Total Pegawai: ${s.totalPegawai}   |   Target: ${s.totalTarget}   |   Progress: ${s.totalProgress}   |   Sisa: ${s.totalSisa}   |   Persentase Total: ${s.totalPersentase}%`
      drawText(margin + 8, y - 16, summaryText, 8.5, true, '0.06 0.09 0.16')
      y -= summaryBoxH + 12
    } else {
      drawText(margin, y - 10, `${options.title} (Lanjutan)`, 10, true, '0.25 0.32 0.42')
      y -= 18
    }

    drawTableHeader()
  }

  startNewPage(true)

  options.rows.forEach((row, idx) => {
    if (y - rowHeight < margin + 24) {
      startNewPage(false)
    }

    const fill = idx % 2 === 1 ? '0.985 0.99 0.995' : '1 1 1'
    drawRect(margin, y - rowHeight, usableWidth, rowHeight, fill, '0.90 0.92 0.95')

    const vals: Record<string, string> = {
      no: String(idx + 1),
      fullName: truncateText(row.fullName, 31),
      userName: truncateText(row.userName ? `@${row.userName}` : '-', 18),
      bidang: truncateText(row.bidang && row.bidang !== '-' ? row.bidang : '-', 14),
      target: String(row.target),
      progress: String(row.progress),
      sisa: String(row.sisa),
      persentase: `${row.persentase}%`,
    }

    let x = margin
    const textY = y - 12
    for (const col of cols) {
      const val = vals[col.key] || '-'
      if (col.align === 'right') {
        const tw = approxNumericWidth(val, 8.5)
        drawText(x + col.width - 5 - tw, textY, val, 8.5, col.key === 'persentase', '0.06 0.09 0.16')
      } else {
        drawText(x + 5, textY, val, 8.5, col.key === 'fullName', '0.06 0.09 0.16')
      }
      x += col.width
    }
    y -= rowHeight
  })

  // Footer total row
  if (y - rowHeight < margin + 12) {
    startNewPage(false)
  }
  const totalTarget = options.rows.reduce((acc, r) => acc + r.target, 0)
  const totalProgress = options.rows.reduce((acc, r) => acc + r.progress, 0)
  const totalSisa = options.rows.reduce((acc, r) => acc + r.sisa, 0)
  const totalPct = totalTarget > 0 ? Math.round((totalProgress / totalTarget) * 1000) / 10 : 0

  drawRect(margin, y - rowHeight, usableWidth, rowHeight, '0.94 0.96 0.99', '0.75 0.80 0.86')
  const footerVals: Record<string, string> = {
    no: '',
    fullName: `Total (${options.rows.length} pegawai)`,
    userName: '',
    bidang: '',
    target: String(totalTarget),
    progress: String(totalProgress),
    sisa: String(totalSisa),
    persentase: `${totalPct}%`,
  }
  let fx = margin
  for (const col of cols) {
    const val = footerVals[col.key]
    if (val) {
      if (col.align === 'right') {
        const tw = approxNumericWidth(val, 8.5)
        drawText(fx + col.width - 5 - tw, y - 12, val, 8.5, true, '0.06 0.09 0.16')
      } else {
        drawText(fx + 5, y - 12, val, 8.5, true, '0.06 0.09 0.16')
      }
    }
    fx += col.width
  }

  pages.push(cmds.join('\n'))

  // Assemble valid PDF 1.4 binary with exact byte offsets
  const encoder = new TextEncoder()
  const objects: string[] = []

  // 1: Catalog, 2: Pages, 3: Helvetica, 4: Helvetica-Bold
  const pageObjStart = 5
  const pageRefs: string[] = []

  pages.forEach((_, i) => {
    const pageObjId = pageObjStart + i * 2
    pageRefs.push(`${pageObjId} 0 R`)
  })

  objects.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`)
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pageRefs.join(' ')}] /Count ${pages.length} >>\nendobj\n`)
  objects.push(`3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`)
  objects.push(`4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n`)

  pages.forEach((stream, i) => {
    const pageObjId = pageObjStart + i * 2
    const contentObjId = pageObjId + 1
    const streamBytes = encoder.encode(stream)
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    )
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n${stream}\nendstream\nendobj\n`
    )
  })

  const chunks: Uint8Array[] = []
  const header = encoder.encode('%PDF-1.4\n')
  chunks.push(header)
  let offset = header.length
  const offsets: number[] = [0]

  for (const objStr of objects) {
    offsets.push(offset)
    const bytes = encoder.encode(objStr)
    chunks.push(bytes)
    offset += bytes.length
  }

  const xrefStart = offset
  const xrefLines = [`xref\n0 ${objects.length + 1}\n`, `0000000000 65535 f \n`]
  for (let i = 1; i < offsets.length; i++) {
    xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
  chunks.push(encoder.encode(xrefLines.join('') + trailer))

  const totalLen = chunks.reduce((s, c) => s + c.length, 0)
  const out = new Uint8Array(totalLen)
  let pos = 0
  for (const c of chunks) {
    out.set(c, pos)
    pos += c.length
  }
  return out
}

export function downloadProgressRekapPdf(options: ProgressRekapPdfOptions): void {
  const bytes = buildProgressRekapPdf(options)
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
  const blob = new Blob([buffer], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = options.filename
  a.click()
  URL.revokeObjectURL(url)
}
