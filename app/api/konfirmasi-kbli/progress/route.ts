import { auth } from '@/lib/auth'
import { pool } from '@/lib/db'
import { ensureTables, initialSeedKonfirmasiKbli } from '@/lib/db/ensure-tables'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

function str(val: any): string {
  if (val === undefined || val === null) return ''
  return String(val).trim()
}

export interface PegawaiKonfirmasiProgress {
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

export async function GET(request: Request) {
  const headers = {
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  }

  const { searchParams } = new URL(request.url)
  const session = await auth.api.getSession({ headers: request.headers }).catch(() => null)
  const sessionUser = session?.user as Record<string, any> | undefined
  const resolvedRole = str(sessionUser?.role) || str(searchParams.get('loginRole'))
  const isAdmin = resolvedRole.toLowerCase().includes('admin')

  if (!isAdmin) {
    return NextResponse.json(
      { error: 'Akses ditolak. Menu ini hanya untuk Administrator.' },
      { status: 403, headers }
    )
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
            LOWER(TRIM(COALESCE(user_name, ''))) AS user_key,
            MAX(TRIM(COALESCE(user_name, ''))) AS raw_user_name,
            COUNT(*) AS target,
            COUNT(*) FILTER (
              WHERE COALESCE(TRIM(kode_kbli_menurut_kab_kota), '') != ''
                 OR COALESCE(status_verifikasi, '') ILIKE '%sudah%'
            ) AS progress
          FROM konfirmasi_kbli
          GROUP BY LOWER(TRIM(COALESCE(user_name, '')))
        `).catch(() => ({ rows: [] })),
      ])

      const users = usersRes.rows || []
      const aggRows = aggRes.rows || []

      // Map aggregated stats by normalized user_key
      const aggMap = new Map<string, { rawUserName: string; target: number; progress: number }>()
      for (const r of aggRows) {
        const key = str(r.user_key).toLowerCase()
        aggMap.set(key, {
          rawUserName: str(r.raw_user_name),
          target: parseInt(r.target || '0', 10),
          progress: parseInt(r.progress || '0', 10),
        })
      }

      const matchedAggKeys = new Set<string>()
      const list: PegawaiKonfirmasiProgress[] = []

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

      // Include any user_name values in konfirmasi_kbli that aren't in "user" table (or unassigned '')
      for (const [key, val] of aggMap.entries()) {
        if (matchedAggKeys.has(key)) continue
        const sisa = Math.max(0, val.target - val.progress)
        const persentase = val.target > 0 ? Math.round((val.progress / val.target) * 1000) / 10 : 0
        list.push({
          key: key || '__unassigned__',
          userName: val.rawUserName || '(Belum Ditugaskan)',
          fullName: val.rawUserName || '(Belum Ditugaskan)',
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
    console.error('Error fetching progress konfirmasi kbli:', error)
  }

  // Fallback in-memory aggregation
  const map = new Map<string, { target: number; progress: number; rawName: string }>()
  for (const row of initialSeedKonfirmasiKbli) {
    const raw = str((row as any).user_name)
    const key = raw.toLowerCase()
    const cur = map.get(key) || { target: 0, progress: 0, rawName: raw || '(Belum Ditugaskan)' }
    cur.target += 1
    if (str(row.kode_kbli_menurut_kab_kota) || str(row.status_verifikasi).toLowerCase().includes('sudah')) {
      cur.progress += 1
    }
    map.set(key, cur)
  }

  const list: PegawaiKonfirmasiProgress[] = Array.from(map.entries()).map(([key, v]) => {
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
