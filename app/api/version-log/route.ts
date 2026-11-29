import fs from 'node:fs'
import path from 'node:path'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export interface VersionEntry {
  version: string
  date: string
  commit: string
  notes: string[]
}

function parseVersionLog(rawText: string): { currentVersion: string; entries: VersionEntry[] } {
  const lines = rawText.split(/\r?\n/)
  const entries: VersionEntry[] = []
  let current: VersionEntry | null = null

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('===')) continue

    const headerMatch = trimmed.match(/^\[([^\]]+)\]\s*-\s*([^|]+?)(?:\s*\|\s*commit:\s*(.+))?$/i)
    if (headerMatch) {
      if (current) entries.push(current)
      current = {
        version: headerMatch[1].trim(),
        date: headerMatch[2].trim(),
        commit: (headerMatch[3] || '-').trim(),
        notes: [],
      }
    } else if (current) {
      current.notes.push(trimmed.replace(/^-\s*/, ''))
    }
  }

  if (current) entries.push(current)

  return {
    currentVersion: entries[0]?.version || '1.01.1',
    entries,
  }
}

export async function GET() {
  const headers = {
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  }

  try {
    const logPath = path.join(process.cwd(), 'VERSION_LOG.txt')
    const rawText = fs.existsSync(logPath)
      ? fs.readFileSync(logPath, 'utf8')
      : '=== VERSION LOG - MONITORING KUALITAS DATA BPS TUBAN ===\n\n[1.01.1] - Initial Release | commit: -\n- Inisialisasi aplikasi Monitoring Kualitas Data BPS Tuban\n'

    const { currentVersion, entries } = parseVersionLog(rawText)

    return NextResponse.json(
      {
        currentVersion,
        entries,
        rawText,
      },
      { headers }
    )
  } catch (error) {
    console.error('Failed to read VERSION_LOG.txt:', error)
    return NextResponse.json(
      {
        currentVersion: '1.01.1',
        entries: [],
        rawText: '',
        error: 'Gagal membaca file VERSION_LOG.txt',
      },
      { status: 500, headers }
    )
  }
}
