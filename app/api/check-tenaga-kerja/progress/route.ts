import { pool } from '@/lib/db'
import { ensureTables, initialSeedTenagaKerja } from '@/lib/db/ensure-tables'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

function str(val: any): string {
  if (val === undefined || val === null) return ''
  return String(val).trim()
}

export interface PegawaiTenagaKerjaProgress {
  key: string
  userName: string
  fullName: string
  role: string
  bidang: string
  target: number
  progress: number
  sisa: number
  persentase: number
}

export async function GET() {
  const headers = {
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  }

  try {
    if (process.env.DATABASE_URL) {
      await ensureTables()

      const [usersRes, aggRes] = await Promise.all([
        pool.query(`
          SELECT id, name, username, email, role, bidang
          FROM "user"
          ORDER BY name ASC
        `).catch(() => ({ rows: [] })),
        pool.query(`
          SELECT
            LOWER(TRIM(COALESCE(username, ''))) AS user_key,
            MAX(TRIM(COALESCE(username, ''))) AS raw_username,
            COUNT(*) AS target,
            COUNT(*) FILTER (
              WHERE tk_laki_konfirm IS NOT NULL
                 OR tk_pr_konfirm IS NOT NULL
                 OR total_tk_konfirm IS NOT NULL
                 OR COALESCE(status, '') ILIKE '%sudah%'
            ) AS progress
          FROM konfirmasi_tenaga_kerja
          GROUP BY LOWER(TRIM(COALESCE(username, '')))
        `).catch(() => ({ rows: [] })),
      ])

      const users = usersRes.rows || []
      const aggRows = aggRes.rows || []

      const aggMap = new Map<string, { rawUsername: string; target: number; progress: number }>()
      for (const r of aggRows) {
        const key = str(r.user_key).toLowerCase()
        aggMap.set(key, {
          rawUsername: str(r.raw_username),
          target: parseInt(r.target || '0', 10),
          progress: parseInt(r.progress || '0', 10),
        })
      }

      const matchedAggKeys = new Set<string>()
      const list: PegawaiTenagaKerjaProgress[] = []

      for (const u of users) {
        const username = str(u.username) || (str(u.email) ? str(u.email).split('@')[0] : '')
        const fullName = str(u.name) || username || '-'
        const uKey = username.toLowerCase()
        const nKey = fullName.toLowerCase()

        let target = 0
        let progress = 0

        if (uKey && aggMap.has(uKey)) {
          const hit = aggMap.get(uKey)!
          target += hit.target
          progress += hit.progress
          matchedAggKeys.add(uKey)
        }
        if (nKey && nKey !== uKey && aggMap.has(nKey)) {
          const hit = aggMap.get(nKey)!
          target += hit.target
          progress += hit.progress
          matchedAggKeys.add(nKey)
        }

        const sisa = Math.max(0, target - progress)
        const persentase = target > 0 ? Math.round((progress / target) * 1000) / 10 : 0

        list.push({
          key: u.id || username || fullName,
          userName: username || fullName,
          fullName,
          role: str(u.role) || 'Petugas',
          bidang: str(u.bidang) || '-',
          target,
          progress,
          sisa,
          persentase,
        })
      }

      for (const [key, val] of aggMap.entries()) {
        if (matchedAggKeys.has(key)) continue
        const sisa = Math.max(0, val.target - val.progress)
        const persentase = val.target > 0 ? Math.round((val.progress / val.target) * 1000) / 10 : 0
        list.push({
          key: key || '__unassigned__',
          userName: val.rawUsername || '(Belum Ditugaskan)',
          fullName: val.rawUsername || '(Belum Ditugaskan)',
          role: key ? 'Pegawai' : '-',
          bidang: '-',
          target: val.target,
          progress: val.progress,
          sisa,
          persentase,
        })
      }

      list.sort((a, b) => {
        if (b.target !== a.target) return b.target - a.target
        if (b.persentase !== a.persentase) return b.persentase - a.persentase
        return a.fullName.localeCompare(b.fullName)
      })

      const totalTarget = list.reduce((s, r) => s + r.target, 0)
      const totalProgress = list.reduce((s, r) => s + r.progress, 0)
      const totalSisa = Math.max(0, totalTarget - totalProgress)
      const totalPersentase = totalTarget > 0 ? Math.round((totalProgress / totalTarget) * 1000) / 10 : 0

      return NextResponse.json(
        {
          data: list,
          summary: {
            totalPegawai: list.length,
            totalTarget,
            totalProgress,
            totalSisa,
            totalPersentase,
          },
        },
        { headers }
      )
    }
  } catch (error) {
    console.error('Error fetching progress check tenaga kerja:', error)
  }

  // Fallback in-memory aggregation
  const map = new Map<string, { target: number; progress: number; rawName: string }>()
  for (const row of initialSeedTenagaKerja) {
    const raw = str((row as any).username)
    const key = raw.toLowerCase()
    const cur = map.get(key) || { target: 0, progress: 0, rawName: raw || '(Belum Ditugaskan)' }
    cur.target += 1
    if (
      row.tk_laki_konfirm !== null ||
      row.tk_pr_konfirm !== null ||
      row.total_tk_konfirm !== null ||
      str(row.status).toLowerCase().includes('sudah')
    ) {
      cur.progress += 1
    }
    map.set(key, cur)
  }

  const list: PegawaiTenagaKerjaProgress[] = Array.from(map.entries()).map(([key, v]) => {
    const sisa = Math.max(0, v.target - v.progress)
    const persentase = v.target > 0 ? Math.round((v.progress / v.target) * 1000) / 10 : 0
    return {
      key: key || '__unassigned__',
      userName: v.rawName,
      fullName: v.rawName,
      role: 'Pegawai',
      bidang: '-',
      target: v.target,
      progress: v.progress,
      sisa,
      persentase,
    }
  })

  const totalTarget = list.reduce((s, r) => s + r.target, 0)
  const totalProgress = list.reduce((s, r) => s + r.progress, 0)
  const totalSisa = Math.max(0, totalTarget - totalProgress)
  const totalPersentase = totalTarget > 0 ? Math.round((totalProgress / totalTarget) * 1000) / 10 : 0

  return NextResponse.json(
    {
      data: list,
      summary: {
        totalPegawai: list.length,
        totalTarget,
        totalProgress,
        totalSisa,
        totalPersentase,
      },
    },
    { headers }
  )
}
