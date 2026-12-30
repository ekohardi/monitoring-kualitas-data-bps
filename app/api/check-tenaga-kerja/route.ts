import { auth } from '@/lib/auth'
import { pool } from '@/lib/db'
import { ensureTables, initialSeedTenagaKerja } from '@/lib/db/ensure-tables'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

function str(val: any): string {
  if (val === undefined || val === null) return ''
  return String(val).trim()
}

function toIntOrNull(val: any): number | null {
  if (val === undefined || val === null) return null
  const s = String(val).trim()
  if (!s || s === '-') return null
  const num = Number(s.replace(/,/g, '.'))
  if (!isNaN(num) && isFinite(num)) return Math.round(num)
  const parsed = parseInt(s.replace(/[^0-9-]/g, ''), 10)
  return isNaN(parsed) ? null : parsed
}

function toNumOrNull(val: any): number | null {
  if (val === undefined || val === null) return null
  const s = String(val).trim()
  if (!s || s === '-') return null
  const normalized = s.includes(',') && !s.includes('.') ? s.replace(',', '.') : s.replace(/,/g, '')
  const num = Number(normalized)
  return !isNaN(num) && isFinite(num) ? num : null
}

function mapRow(row: Record<string, any>, fallbackIdx = 0) {
  const id = row.id ?? fallbackIdx + 1
  const tkLaki = toIntOrNull(row.tk_laki) ?? 0
  const tkPr = toIntOrNull(row.tk_pr) ?? 0
  const totalTkJkn = toIntOrNull(row.total_tk_jkn) ?? tkLaki + tkPr
  const tkLakiKonfirm = toIntOrNull(row.tk_laki_konfirm)
  const tkPrKonfirm = toIntOrNull(row.tk_pr_konfirm)
  const totalTkKonfirm =
    toIntOrNull(row.total_tk_konfirm) ??
    (tkLakiKonfirm !== null || tkPrKonfirm !== null ? (tkLakiKonfirm ?? 0) + (tkPrKonfirm ?? 0) : null)

  const rawStatus = str(row.status)
  const isConfirmed = Boolean(
    tkLakiKonfirm !== null ||
    tkPrKonfirm !== null ||
    totalTkKonfirm !== null ||
    rawStatus.toLowerCase().includes('sudah')
  )

  return {
    id,
    assignmentId: str(row.assignment_id) || `TK-${id}`,
    codeIdentity: str(row.code_identity) || '-',
    kec: str(row.kec ?? row.KEC) || '-',
    desa: str(row.desa ?? row.DESA) || '-',
    kategori: str(row.kategori) || '-',
    kbliAkhir: str(row.kbli_akhir) || '-',
    namaUsaha: str(row.nama_usaha) || '-',
    skalaUsaha: str(row.skala_usaha) || '-',
    tahunOperasi: str(row.tahun_operasi) || '-',
    tkLaki,
    tkPr,
    totalTkJkn,
    tkLakiKonfirm,
    tkPrKonfirm,
    totalTkKonfirm,
    tkDibayar: toIntOrNull(row.tk_dibayar),
    tkTdkDibayar: toIntOrNull(row.tk_tdk_dibayar),
    pendapatan: str(row.pendapatan),
    gaji: str(row.gaji),
    kegUtama: str(row.keg_utama),
    biayaProduksi: toNumOrNull(row.biaya_produksi) ?? 0,
    biayaPembelian: toNumOrNull(row.biaya_pembelian) ?? 0,
    operasional: toNumOrNull(row.operasional) ?? 0,
    nonOperasional: toNumOrNull(row.non_operasional) ?? 0,
    totalPengeluaran: toNumOrNull(row.total_pengeluaran) ?? 0,
    keterangan: str(row.keterangan),
    catatan: str(row.catatan),
    username: str(row.username),
    status: isConfirmed ? 'Sudah Dicek' : 'Belum Dicek',
    isConfirmed,
    confirmedBy: str(row.confirmed_by),
    confirmedAt: str(row.confirmed_at),
  }
}

let memoryStore = initialSeedTenagaKerja.map((item, idx) => mapRow({ ...item, id: idx + 1 }, idx))
let tkColumnsEnsured = false

async function ensureTkColumns() {
  if (tkColumnsEnsured || !process.env.DATABASE_URL) return
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS konfirmasi_tenaga_kerja (
        id SERIAL PRIMARY KEY,
        assignment_id TEXT,
        code_identity TEXT,
        kec TEXT,
        desa TEXT,
        kategori TEXT,
        kbli_akhir TEXT,
        nama_usaha TEXT,
        skala_usaha TEXT,
        tahun_operasi TEXT,
        tk_laki INTEGER DEFAULT 0,
        tk_pr INTEGER DEFAULT 0,
        total_tk_jkn INTEGER DEFAULT 0,
        tk_laki_konfirm INTEGER,
        tk_pr_konfirm INTEGER,
        total_tk_konfirm INTEGER,
        tk_dibayar INTEGER,
        tk_tdk_dibayar INTEGER,
        pendapatan TEXT,
        gaji TEXT,
        keg_utama TEXT,
        biaya_produksi NUMERIC(18, 2) DEFAULT 0,
        biaya_pembelian NUMERIC(18, 2) DEFAULT 0,
        operasional NUMERIC(18, 2) DEFAULT 0,
        non_operasional NUMERIC(18, 2) DEFAULT 0,
        total_pengeluaran NUMERIC(18, 2) DEFAULT 0,
        keterangan TEXT,
        catatan TEXT,
        username TEXT,
        status TEXT DEFAULT 'Belum Dicek',
        confirmed_by TEXT,
        confirmed_at TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `)
    const alters = [
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS id SERIAL`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS assignment_id TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS code_identity TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS kec TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS desa TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS kategori TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS kbli_akhir TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS nama_usaha TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS skala_usaha TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS tahun_operasi TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS tk_laki INTEGER DEFAULT 0`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS tk_pr INTEGER DEFAULT 0`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS total_tk_jkn INTEGER DEFAULT 0`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS tk_laki_konfirm INTEGER`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS tk_pr_konfirm INTEGER`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS total_tk_konfirm INTEGER`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS tk_dibayar INTEGER`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS tk_tdk_dibayar INTEGER`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS pendapatan TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS gaji TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS keg_utama TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS biaya_produksi NUMERIC(18, 2) DEFAULT 0`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS biaya_pembelian NUMERIC(18, 2) DEFAULT 0`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS operasional NUMERIC(18, 2) DEFAULT 0`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS non_operasional NUMERIC(18, 2) DEFAULT 0`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS total_pengeluaran NUMERIC(18, 2) DEFAULT 0`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS keterangan TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS catatan TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS username TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Belum Dicek'`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS confirmed_by TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS confirmed_at TEXT`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP`,
      `ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP`,
    ]
    for (const sql of alters) {
      await pool.query(sql).catch(() => null)
    }
    tkColumnsEnsured = true
  } catch (err) {
    console.error('ensureTkColumns error:', err)
  }
}

export async function GET(request: Request) {
  const headers = {
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  }

  const { searchParams } = new URL(request.url)
  const pageParam = parseInt(searchParams.get('page') || '1', 10)
  const page = isNaN(pageParam) || pageParam < 1 ? 1 : pageParam
  const pageSizeParam = parseInt(searchParams.get('pageSize') || searchParams.get('limit') || '20', 10)
  const pageSize = isNaN(pageSizeParam) || pageSizeParam < 1 ? 20 : Math.min(pageSizeParam, 200)
  const search = (searchParams.get('query') || searchParams.get('search') || '').trim()
  const kecParam = (searchParams.get('kec') || '').trim()
  const kategoriParam = (searchParams.get('kategori') || '').trim()
  const skalaParam = (searchParams.get('skala') || '').trim()
  const statusParam = (searchParams.get('status') || '').trim()
  const usernameParam = (searchParams.get('username') || '').trim()
  const sortByParam = (searchParams.get('sortBy') || 'id').trim()
  const sortDirParam = (searchParams.get('sortDir') || 'asc').trim().toLowerCase() === 'desc' ? 'DESC' : 'ASC'
  const offset = (page - 1) * pageSize

  const sortColumnMap: Record<string, string> = {
    id: 'id',
    assignment_id: 'assignment_id',
    code_identity: 'code_identity',
    kec: 'kec',
    desa: 'desa',
    kategori: 'kategori',
    kbli_akhir: 'kbli_akhir',
    nama_usaha: 'nama_usaha',
    skala_usaha: 'skala_usaha',
    tahun_operasi: 'tahun_operasi',
    tk_laki: 'tk_laki',
    tk_pr: 'tk_pr',
    total_tk_jkn: 'total_tk_jkn',
    tk_laki_konfirm: 'tk_laki_konfirm',
    tk_pr_konfirm: 'tk_pr_konfirm',
    total_tk_konfirm: 'total_tk_konfirm',
    tk_dibayar: 'tk_dibayar',
    tk_tdk_dibayar: 'tk_tdk_dibayar',
    pendapatan: 'pendapatan',
    gaji: 'gaji',
    keg_utama: 'keg_utama',
    biaya_produksi: 'biaya_produksi',
    biaya_pembelian: 'biaya_pembelian',
    operasional: 'operasional',
    non_operasional: 'non_operasional',
    total_pengeluaran: 'total_pengeluaran',
    keterangan: 'keterangan',
    catatan: 'catatan',
    username: 'username',
    status: `(CASE WHEN tk_laki_konfirm IS NOT NULL OR tk_pr_konfirm IS NOT NULL OR total_tk_konfirm IS NOT NULL OR COALESCE(status, '') ILIKE '%sudah%' THEN 1 ELSE 0 END)`,
  }
  const orderExpr = sortColumnMap[sortByParam] || 'id'

  const session = await auth.api.getSession({ headers: request.headers }).catch(() => null)
  const sessionUser = session?.user as Record<string, any> | undefined
  const resolvedRole = str(sessionUser?.role) || str(searchParams.get('loginRole'))
  const resolvedUsername = str(sessionUser?.username) || str(searchParams.get('loginUser'))
  const resolvedName = str(sessionUser?.name) || str(searchParams.get('loginName'))
  const isAdmin = resolvedRole.toLowerCase().includes('admin')
  const primaryUser = resolvedUsername || resolvedName
  const userKeys = primaryUser ? [primaryUser.toLowerCase()] : []

  try {
    if (process.env.DATABASE_URL) {
      await ensureTables()
      await ensureTkColumns()

      const baseConditions: string[] = []
      const baseParams: any[] = []

      if (!isAdmin) {
        if (userKeys.length > 0) {
          baseParams.push(userKeys)
          baseConditions.push(`LOWER(TRIM(COALESCE(username, ''))) = ANY($${baseParams.length}::text[])`)
        } else {
          baseConditions.push('1 = 0')
        }
      }

      const whereConditions: string[] = [...baseConditions]
      const params: any[] = [...baseParams]

      if (search) {
        params.push(`%${search}%`)
        const idx = params.length
        whereConditions.push(`(
          COALESCE(assignment_id, '') ILIKE $${idx} OR
          COALESCE(code_identity, '') ILIKE $${idx} OR
          COALESCE(kec, '') ILIKE $${idx} OR
          COALESCE(desa, '') ILIKE $${idx} OR
          COALESCE(kategori, '') ILIKE $${idx} OR
          COALESCE(kbli_akhir, '') ILIKE $${idx} OR
          COALESCE(nama_usaha, '') ILIKE $${idx} OR
          COALESCE(skala_usaha, '') ILIKE $${idx} OR
          COALESCE(keg_utama, '') ILIKE $${idx} OR
          COALESCE(keterangan, '') ILIKE $${idx} OR
          COALESCE(catatan, '') ILIKE $${idx} OR
          COALESCE(username, '') ILIKE $${idx}
        )`)
      }

      if (kecParam && kecParam.toLowerCase() !== 'semua') {
        params.push(kecParam)
        whereConditions.push(`LOWER(TRIM(COALESCE(kec, ''))) = LOWER(TRIM($${params.length}))`)
      }

      if (kategoriParam && kategoriParam.toLowerCase() !== 'semua') {
        params.push(kategoriParam)
        whereConditions.push(`LOWER(TRIM(COALESCE(kategori, ''))) = LOWER(TRIM($${params.length}))`)
      }

      if (skalaParam && skalaParam.toLowerCase() !== 'semua') {
        params.push(skalaParam)
        whereConditions.push(`LOWER(TRIM(COALESCE(skala_usaha, ''))) = LOWER(TRIM($${params.length}))`)
      }

      if (usernameParam && usernameParam.toLowerCase() !== 'semua') {
        params.push(usernameParam)
        whereConditions.push(`LOWER(TRIM(COALESCE(username, ''))) = LOWER(TRIM($${params.length}))`)
      }

      if (statusParam) {
        const sLower = statusParam.toLowerCase()
        if (sLower.includes('sudah')) {
          whereConditions.push(`(
            tk_laki_konfirm IS NOT NULL OR
            tk_pr_konfirm IS NOT NULL OR
            total_tk_konfirm IS NOT NULL OR
            COALESCE(status, '') ILIKE '%sudah%'
          )`)
        } else if (sLower.includes('belum')) {
          whereConditions.push(`(
            tk_laki_konfirm IS NULL AND
            tk_pr_konfirm IS NULL AND
            total_tk_konfirm IS NULL AND
            (status IS NULL OR status NOT ILIKE '%sudah%')
          )`)
        }
      }

      const baseWhereClause = baseConditions.length > 0 ? `WHERE ${baseConditions.join(' AND ')}` : ''
      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : ''

      const countSql = `SELECT COUNT(*) AS total FROM konfirmasi_tenaga_kerja ${whereClause}`
      const statsSql = `
        SELECT
          COUNT(*) AS total_all,
          COUNT(*) FILTER (
            WHERE tk_laki_konfirm IS NOT NULL
               OR tk_pr_konfirm IS NOT NULL
               OR total_tk_konfirm IS NOT NULL
               OR COALESCE(status, '') ILIKE '%sudah%'
          ) AS sudah_count
        FROM konfirmasi_tenaga_kerja
        ${baseWhereClause}
      `
      const kecSql = `SELECT DISTINCT TRIM(kec) AS v FROM konfirmasi_tenaga_kerja ${baseWhereClause ? `${baseWhereClause} AND` : 'WHERE'} kec IS NOT NULL AND TRIM(kec) != '' AND TRIM(kec) != '-' ORDER BY v ASC`
      const katSql = `SELECT DISTINCT TRIM(kategori) AS v FROM konfirmasi_tenaga_kerja ${baseWhereClause ? `${baseWhereClause} AND` : 'WHERE'} kategori IS NOT NULL AND TRIM(kategori) != '' AND TRIM(kategori) != '-' ORDER BY v ASC`
      const skalaSql = `SELECT DISTINCT TRIM(skala_usaha) AS v FROM konfirmasi_tenaga_kerja ${baseWhereClause ? `${baseWhereClause} AND` : 'WHERE'} skala_usaha IS NOT NULL AND TRIM(skala_usaha) != '' AND TRIM(skala_usaha) != '-' ORDER BY v ASC`
      const userSql = `SELECT DISTINCT TRIM(username) AS v FROM konfirmasi_tenaga_kerja ${baseWhereClause ? `${baseWhereClause} AND` : 'WHERE'} username IS NOT NULL AND TRIM(username) != '' AND TRIM(username) != '-' ORDER BY v ASC`
      const dataSql = `
        SELECT *
        FROM konfirmasi_tenaga_kerja
        ${whereClause}
        ORDER BY ${orderExpr} ${sortDirParam} NULLS LAST, id ASC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}
      `

      const [countRes, statsRes, kecRes, katRes, skalaRes, userRes, dataRes] = await Promise.all([
        pool.query(countSql, params).catch(() => ({ rows: [{ total: '0' }] })),
        pool.query(statsSql, baseParams).catch(() => ({ rows: [{ total_all: '0', sudah_count: '0' }] })),
        pool.query(kecSql, baseParams).catch(() => ({ rows: [] })),
        pool.query(katSql, baseParams).catch(() => ({ rows: [] })),
        pool.query(skalaSql, baseParams).catch(() => ({ rows: [] })),
        pool.query(userSql, baseParams).catch(() => ({ rows: [] })),
        pool.query(dataSql, [...params, pageSize, offset]).catch(() => ({ rows: [] })),
      ])

      const total = parseInt(countRes.rows[0]?.total || '0', 10)
      const totalAll = parseInt(statsRes.rows[0]?.total_all || '0', 10)
      const sudahCount = parseInt(statsRes.rows[0]?.sudah_count || '0', 10)
      const belumCount = Math.max(0, totalAll - sudahCount)
      const totalPages = Math.max(1, Math.ceil(total / pageSize))

      return NextResponse.json(
        {
          data: dataRes.rows.map((r, i) => mapRow(r, offset + i)),
          total,
          totalAll,
          sudahCount,
          belumCount,
          page,
          pageSize,
          totalPages,
          kecList: kecRes.rows.map((r: any) => r.v).filter(Boolean),
          kategoriList: katRes.rows.map((r: any) => r.v).filter(Boolean),
          skalaList: skalaRes.rows.map((r: any) => r.v).filter(Boolean),
          usernameList: userRes.rows.map((r: any) => r.v).filter(Boolean),
          isAdmin,
          scopedUser: isAdmin ? null : (primaryUser || null),
        },
        { headers }
      )
    }
  } catch (error) {
    console.error('Error fetching konfirmasi_tenaga_kerja:', error)
  }

  // Fallback in-memory response
  const scopedMemory = isAdmin
    ? memoryStore
    : userKeys.length > 0
      ? memoryStore.filter(item => userKeys.includes((item.username || '').trim().toLowerCase()))
      : []

  let filtered = scopedMemory
  if (search) {
    const q = search.toLowerCase()
    filtered = filtered.filter(item =>
      [item.assignmentId, item.codeIdentity, item.kec, item.desa, item.kategori, item.kbliAkhir, item.namaUsaha, item.skalaUsaha, item.kegUtama, item.keterangan, item.catatan, item.username]
        .some(v => (v || '').toLowerCase().includes(q))
    )
  }
  if (kecParam && kecParam.toLowerCase() !== 'semua') {
    filtered = filtered.filter(i => i.kec.toLowerCase() === kecParam.toLowerCase())
  }
  if (kategoriParam && kategoriParam.toLowerCase() !== 'semua') {
    filtered = filtered.filter(i => i.kategori.toLowerCase() === kategoriParam.toLowerCase())
  }
  if (skalaParam && skalaParam.toLowerCase() !== 'semua') {
    filtered = filtered.filter(i => i.skalaUsaha.toLowerCase() === skalaParam.toLowerCase())
  }
  if (usernameParam && usernameParam.toLowerCase() !== 'semua') {
    filtered = filtered.filter(i => i.username.toLowerCase() === usernameParam.toLowerCase())
  }
  if (statusParam) {
    const sLower = statusParam.toLowerCase()
    if (sLower.includes('sudah')) filtered = filtered.filter(i => i.isConfirmed)
    else if (sLower.includes('belum')) filtered = filtered.filter(i => !i.isConfirmed)
  }

  const fieldMap: Record<string, keyof ReturnType<typeof mapRow>> = {
    id: 'id',
    assignment_id: 'assignmentId',
    code_identity: 'codeIdentity',
    kec: 'kec',
    desa: 'desa',
    kategori: 'kategori',
    kbli_akhir: 'kbliAkhir',
    nama_usaha: 'namaUsaha',
    skala_usaha: 'skalaUsaha',
    tahun_operasi: 'tahunOperasi',
    tk_laki: 'tkLaki',
    tk_pr: 'tkPr',
    total_tk_jkn: 'totalTkJkn',
    tk_laki_konfirm: 'tkLakiKonfirm',
    tk_pr_konfirm: 'tkPrKonfirm',
    total_tk_konfirm: 'totalTkKonfirm',
    tk_dibayar: 'tkDibayar',
    tk_tdk_dibayar: 'tkTdkDibayar',
    pendapatan: 'pendapatan',
    gaji: 'gaji',
    keg_utama: 'kegUtama',
    biaya_produksi: 'biayaProduksi',
    biaya_pembelian: 'biayaPembelian',
    operasional: 'operasional',
    non_operasional: 'nonOperasional',
    total_pengeluaran: 'totalPengeluaran',
    keterangan: 'keterangan',
    catatan: 'catatan',
    username: 'username',
    status: 'status',
  }
  const sortField = fieldMap[sortByParam] || 'id'
  filtered = [...filtered].sort((a, b) => {
    const va = a[sortField]
    const vb = b[sortField]
    if (va === null || va === undefined || va === '') return 1
    if (vb === null || vb === undefined || vb === '') return -1
    let cmp = 0
    if (typeof va === 'number' && typeof vb === 'number') {
      cmp = va - vb
    } else {
      cmp = String(va).localeCompare(String(vb), 'id', { numeric: true, sensitivity: 'base' })
    }
    return sortDirParam === 'DESC' ? -cmp : cmp
  })

  const total = filtered.length
  const totalAll = scopedMemory.length
  const sudahCount = scopedMemory.filter(i => i.isConfirmed).length
  const belumCount = Math.max(0, totalAll - sudahCount)
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return NextResponse.json(
    {
      data: filtered.slice(offset, offset + pageSize),
      total,
      totalAll,
      sudahCount,
      belumCount,
      page,
      pageSize,
      totalPages,
      kecList: Array.from(new Set(scopedMemory.map(i => i.kec).filter(v => v && v !== '-'))).sort(),
      kategoriList: Array.from(new Set(scopedMemory.map(i => i.kategori).filter(v => v && v !== '-'))).sort(),
      skalaList: Array.from(new Set(scopedMemory.map(i => i.skalaUsaha).filter(v => v && v !== '-'))).sort(),
      usernameList: Array.from(new Set(scopedMemory.map(i => i.username).filter(v => v && v !== '-'))).sort(),
      isAdmin,
      scopedUser: isAdmin ? null : (primaryUser || null),
    },
    { headers }
  )
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action, rows, id, assignmentId, tkLakiKonfirm, tkPrKonfirm, totalTkKonfirm, tkDibayar, tkTdkDibayar, pendapatan, gaji, kegUtama, catatan, username, confirmedBy } = body || {}

    if (action === 'import' && Array.isArray(rows)) {
      let importedCount = 0
      let createdCount = 0
      let updatedCount = 0

      const normalizeRow = (row: Record<string, any>) => {
        const map = new Map<string, string>()
        for (const [k, v] of Object.entries(row)) {
          if (v !== undefined && v !== null) {
            const normKey = String(k).toLowerCase().replace(/[^a-z0-9]/g, '')
            map.set(normKey, String(v).trim())
          }
        }
        const get = (keys: string[]) => {
          for (const k of keys) {
            const norm = k.toLowerCase().replace(/[^a-z0-9]/g, '')
            const val = map.get(norm)
            if (val !== undefined && val !== '') return val
          }
          return ''
        }

        const tkL = toIntOrNull(get(['tk_laki', 'tklaki'])) ?? 0
        const tkP = toIntOrNull(get(['tk_pr', 'tkpr'])) ?? 0
        const tkJkn = toIntOrNull(get(['total_tk_jkn', 'totaltkjkn', 'total_tk'])) ?? tkL + tkP
        const tkLK = toIntOrNull(get(['tk_laki_konfirm', 'tklakikonfirm']))
        const tkPK = toIntOrNull(get(['tk_pr_konfirm', 'tkprkonfirm']))
        const tkTotK = toIntOrNull(get(['total_tk_konfirm', 'totaltkkonfirm'])) ??
          (tkLK !== null || tkPK !== null ? (tkLK ?? 0) + (tkPK ?? 0) : null)

        const rawTahun = get(['tahun_operasi', 'tahunoperasi', 'tahun'])
        const tahunOperasi = !rawTahun || rawTahun === '-' ? null : rawTahun

        return {
          assignment_id: get(['assignment_id', 'assignmentid']),
          code_identity: get(['code_identity', 'codeidentity', 'identity']),
          kec: get(['kec', 'kecamatan']),
          desa: get(['desa', 'kelurahan']),
          kategori: get(['kategori', 'category']),
          kbli_akhir: get(['kbli_akhir', 'kbliakhir', 'kbli']),
          nama_usaha: get(['nama_usaha', 'namausaha', 'nama']),
          skala_usaha: get(['skala_usaha', 'skalausaha', 'skala']),
          tahun_operasi: tahunOperasi,
          tk_laki: tkL,
          tk_pr: tkP,
          total_tk_jkn: tkJkn,
          tk_laki_konfirm: tkLK,
          tk_pr_konfirm: tkPK,
          total_tk_konfirm: tkTotK,
          tk_dibayar: toIntOrNull(get(['tk_dibayar', 'tkdibayar'])),
          tk_tdk_dibayar: toIntOrNull(get(['tk_tdk_dibayar', 'tktdkdibayar', 'tk_tidak_dibayar'])),
          pendapatan: get(['pendapatan', 'omzet', 'revenue']),
          gaji: get(['gaji', 'salary', 'upah']),
          keg_utama: get(['keg_utama', 'kegutama', 'kegiatan_utama', 'kegiatanutama']),
          biaya_produksi: toNumOrNull(get(['biaya_produksi', 'biayaproduksi'])) ?? 0,
          biaya_pembelian: toNumOrNull(get(['biaya_pembelian', 'biayapembelian'])) ?? 0,
          operasional: toNumOrNull(get(['operasional'])) ?? 0,
          non_operasional: toNumOrNull(get(['non_operasional', 'nonoperasional'])) ?? 0,
          total_pengeluaran: toNumOrNull(get(['total_pengeluaran', 'totalpengeluaran'])) ?? 0,
          keterangan: get(['keterangan', 'ket']),
          catatan: get(['catatan', 'note', 'notes']),
          username: get(['username', 'user_name', 'user']),
          status: tkLK !== null || tkPK !== null || tkTotK !== null ? 'Sudah Dicek' : 'Belum Dicek',
        }
      }

      if (process.env.DATABASE_URL) {
        await ensureTables()
        await ensureTkColumns()

        for (const rawRow of rows) {
          const r = normalizeRow(rawRow)
          if (!r.assignment_id && !r.code_identity && !r.nama_usaha) continue

          let hasExisting = false
          if (r.assignment_id) {
            const existRes = await pool.query(
              `SELECT 1 FROM konfirmasi_tenaga_kerja WHERE LOWER(TRIM(assignment_id)) = LOWER(TRIM($1)) LIMIT 1`,
              [r.assignment_id]
            )
            hasExisting = existRes.rows.length > 0
          }

          if (hasExisting) {
            await pool.query(
              `UPDATE konfirmasi_tenaga_kerja SET
                code_identity = COALESCE(NULLIF($1, ''), code_identity),
                kec = COALESCE(NULLIF($2, ''), kec),
                desa = COALESCE(NULLIF($3, ''), desa),
                kategori = COALESCE(NULLIF($4, ''), kategori),
                kbli_akhir = COALESCE(NULLIF($5, ''), kbli_akhir),
                nama_usaha = COALESCE(NULLIF($6, ''), nama_usaha),
                skala_usaha = COALESCE(NULLIF($7, ''), skala_usaha),
                tahun_operasi = COALESCE($8, tahun_operasi),
                tk_laki = $9,
                tk_pr = $10,
                total_tk_jkn = $11,
                tk_laki_konfirm = COALESCE($12, tk_laki_konfirm),
                tk_pr_konfirm = COALESCE($13, tk_pr_konfirm),
                total_tk_konfirm = COALESCE($14, total_tk_konfirm),
                tk_dibayar = COALESCE($15, tk_dibayar),
                tk_tdk_dibayar = COALESCE($16, tk_tdk_dibayar),
                pendapatan = COALESCE(NULLIF($17, ''), pendapatan),
                gaji = COALESCE(NULLIF($18, ''), gaji),
                keg_utama = COALESCE(NULLIF($19, ''), keg_utama),
                biaya_produksi = COALESCE($20, biaya_produksi),
                biaya_pembelian = COALESCE($21, biaya_pembelian),
                operasional = COALESCE($22, operasional),
                non_operasional = COALESCE($23, non_operasional),
                total_pengeluaran = COALESCE($24, total_pengeluaran),
                keterangan = COALESCE(NULLIF($25, ''), keterangan),
                catatan = COALESCE(NULLIF($26, ''), catatan),
                username = COALESCE(NULLIF($27, ''), username),
                updated_at = CURRENT_TIMESTAMP
              WHERE LOWER(TRIM(assignment_id)) = LOWER(TRIM($28))`,
              [
                r.code_identity, r.kec, r.desa, r.kategori, r.kbli_akhir, r.nama_usaha,
                r.skala_usaha, r.tahun_operasi, r.tk_laki, r.tk_pr, r.total_tk_jkn,
                r.tk_laki_konfirm, r.tk_pr_konfirm, r.total_tk_konfirm, r.tk_dibayar, r.tk_tdk_dibayar,
                r.pendapatan, r.gaji, r.keg_utama, r.biaya_produksi, r.biaya_pembelian,
                r.operasional, r.non_operasional, r.total_pengeluaran, r.keterangan, r.catatan, r.username, r.assignment_id,
              ]
            )
            updatedCount++
          } else {
            await pool.query(
              `INSERT INTO konfirmasi_tenaga_kerja (
                assignment_id, code_identity, kec, desa, kategori, kbli_akhir,
                nama_usaha, skala_usaha, tahun_operasi, tk_laki, tk_pr, total_tk_jkn,
                tk_laki_konfirm, tk_pr_konfirm, total_tk_konfirm, tk_dibayar, tk_tdk_dibayar,
                pendapatan, gaji, keg_utama, biaya_produksi, biaya_pembelian, operasional, non_operasional, total_pengeluaran, keterangan, catatan,
                username, status
              ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29)`,
              [
                r.assignment_id, r.code_identity, r.kec, r.desa, r.kategori, r.kbli_akhir,
                r.nama_usaha, r.skala_usaha, r.tahun_operasi, r.tk_laki, r.tk_pr, r.total_tk_jkn,
                r.tk_laki_konfirm, r.tk_pr_konfirm, r.total_tk_konfirm, r.tk_dibayar, r.tk_tdk_dibayar,
                r.pendapatan, r.gaji, r.keg_utama, r.biaya_produksi, r.biaya_pembelian, r.operasional, r.non_operasional, r.total_pengeluaran, r.keterangan, r.catatan,
                r.username, r.status,
              ]
            )
            createdCount++
          }
          importedCount++
        }

        const actor = str(confirmedBy) || 'Petugas'
        const initials = actor.split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'PT'
        if (importedCount > 0) {
          await pool.query(
            `INSERT INTO activity_logs (user_initials, user_name, action_text) VALUES ($1, $2, $3)`,
            [initials, actor, `Mengimpor ${importedCount} baris CSV ke konfirmasi_tenaga_kerja (${createdCount} baru, ${updatedCount} diperbarui)`]
          ).catch(() => null)
        }

        return NextResponse.json({ ok: true, importedCount, createdCount, updatedCount })
      }

      // In-memory import
      for (const rawRow of rows) {
        const r = normalizeRow(rawRow)
        if (!r.assignment_id && !r.code_identity && !r.nama_usaha) continue
        const nextId = memoryStore.reduce((m, x) => Math.max(m, x.id), 0) + 1
        memoryStore.push(mapRow({ ...r, id: nextId }))
        createdCount++
        importedCount++
      }
      return NextResponse.json({ ok: true, importedCount, createdCount, updatedCount })
    }

    // Save confirmation for a single row
    if (!id && !assignmentId) {
      return NextResponse.json({ error: 'ID atau assignmentId wajib diisi' }, { status: 400 })
    }

    const lk = toIntOrNull(tkLakiKonfirm)
    const pr = toIntOrNull(tkPrKonfirm)
    const tot = toIntOrNull(totalTkKonfirm) ?? ((lk ?? 0) + (pr ?? 0))
    const dibayarVal = toIntOrNull(tkDibayar)
    const tdkDibayarVal = toIntOrNull(tkTdkDibayar)

    if (
      lk === null &&
      pr === null &&
      toIntOrNull(totalTkKonfirm) === null &&
      dibayarVal === null &&
      tdkDibayarVal === null &&
      !str(pendapatan) &&
      !str(gaji) &&
      !str(kegUtama) &&
      !str(catatan)
    ) {
      return NextResponse.json({ error: 'Isi minimal satu nilai konfirmasi tenaga kerja' }, { status: 400 })
    }

    const finalLk = lk ?? 0
    const finalPr = pr ?? 0
    const finalTot = tot
    const finalPendapatan = str(pendapatan)
    const finalGaji = str(gaji)
    const finalKegUtama = str(kegUtama)
    const finalCatatan = str(catatan)
    const actor = str(confirmedBy) || 'Petugas'
    const finalUsername = str(username)
    const nowText = new Date().toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

    if (process.env.DATABASE_URL) {
      await ensureTables()
      await ensureTkColumns()

      const useAssignment = assignmentId && !String(assignmentId).startsWith('TK-')
      const updateSql = id
        ? `
          UPDATE konfirmasi_tenaga_kerja
          SET tk_laki_konfirm = $1,
              tk_pr_konfirm = $2,
              total_tk_konfirm = $3,
              tk_dibayar = COALESCE($4, tk_dibayar),
              tk_tdk_dibayar = COALESCE($5, tk_tdk_dibayar),
              pendapatan = COALESCE(NULLIF($6, ''), pendapatan),
              gaji = COALESCE(NULLIF($7, ''), gaji),
              keg_utama = COALESCE(NULLIF($8, ''), keg_utama),
              catatan = COALESCE(NULLIF($9, ''), catatan),
              username = COALESCE(NULLIF($10, ''), username),
              status = 'Sudah Dicek',
              confirmed_by = $11,
              confirmed_at = $12,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = $13
          RETURNING *
        `
        : `
          UPDATE konfirmasi_tenaga_kerja
          SET tk_laki_konfirm = $1,
              tk_pr_konfirm = $2,
              total_tk_konfirm = $3,
              tk_dibayar = COALESCE($4, tk_dibayar),
              tk_tdk_dibayar = COALESCE($5, tk_tdk_dibayar),
              pendapatan = COALESCE(NULLIF($6, ''), pendapatan),
              gaji = COALESCE(NULLIF($7, ''), gaji),
              keg_utama = COALESCE(NULLIF($8, ''), keg_utama),
              catatan = COALESCE(NULLIF($9, ''), catatan),
              username = COALESCE(NULLIF($10, ''), username),
              status = 'Sudah Dicek',
              confirmed_by = $11,
              confirmed_at = $12,
              updated_at = CURRENT_TIMESTAMP
          WHERE LOWER(TRIM(assignment_id)) = LOWER(TRIM($13))
          RETURNING *
        `

      let res = await pool.query(updateSql, [finalLk, finalPr, finalTot, dibayarVal, tdkDibayarVal, finalPendapatan, finalGaji, finalKegUtama, finalCatatan, finalUsername, actor, nowText, id ?? assignmentId])
      if (res.rows.length === 0 && id && useAssignment) {
        res = await pool.query(
          `
            UPDATE konfirmasi_tenaga_kerja
            SET tk_laki_konfirm = $1,
                tk_pr_konfirm = $2,
                total_tk_konfirm = $3,
                tk_dibayar = COALESCE($4, tk_dibayar),
                tk_tdk_dibayar = COALESCE($5, tk_tdk_dibayar),
                pendapatan = COALESCE(NULLIF($6, ''), pendapatan),
                gaji = COALESCE(NULLIF($7, ''), gaji),
                keg_utama = COALESCE(NULLIF($8, ''), keg_utama),
                catatan = COALESCE(NULLIF($9, ''), catatan),
                username = COALESCE(NULLIF($10, ''), username),
                status = 'Sudah Dicek',
                confirmed_by = $11,
                confirmed_at = $12,
                updated_at = CURRENT_TIMESTAMP
            WHERE LOWER(TRIM(assignment_id)) = LOWER(TRIM($13))
            RETURNING *
          `,
          [finalLk, finalPr, finalTot, dibayarVal, tdkDibayarVal, finalPendapatan, finalGaji, finalKegUtama, finalCatatan, finalUsername, actor, nowText, assignmentId]
        )
      }
      if (res.rows.length === 0) {
        return NextResponse.json({ error: 'Data tidak ditemukan' }, { status: 404 })
      }

      const item = mapRow(res.rows[0])
      const initials = actor.split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'PT'
      await pool.query(
        `INSERT INTO activity_logs (user_initials, user_name, action_text) VALUES ($1, $2, $3)`,
        [initials, actor, `Konfirmasi Tenaga Kerja ${item.namaUsaha} (${item.assignmentId}): L=${finalLk}, P=${finalPr}, Total=${finalTot}`]
      ).catch(() => null)

      return NextResponse.json({ ok: true, item })
    }

    let updated: ReturnType<typeof mapRow> | null = null
    memoryStore = memoryStore.map(r => {
      const match = id ? r.id === id : r.assignmentId.toLowerCase() === String(assignmentId).toLowerCase()
      if (!match) return r
      updated = {
        ...r,
        tkLakiKonfirm: finalLk,
        tkPrKonfirm: finalPr,
        totalTkKonfirm: finalTot,
        tkDibayar: dibayarVal ?? r.tkDibayar,
        tkTdkDibayar: tdkDibayarVal ?? r.tkTdkDibayar,
        pendapatan: finalPendapatan || r.pendapatan,
        gaji: finalGaji || r.gaji,
        kegUtama: finalKegUtama || r.kegUtama,
        catatan: finalCatatan || r.catatan,
        username: finalUsername || r.username,
        status: 'Sudah Dicek',
        isConfirmed: true,
        confirmedBy: actor,
        confirmedAt: nowText,
      }
      return updated
    })

    if (!updated) {
      return NextResponse.json({ error: 'Data tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json({ ok: true, item: updated })
  } catch (error: any) {
    console.error('Error saving konfirmasi_tenaga_kerja:', error)
    return NextResponse.json({ error: error?.message || 'Gagal menyimpan data Check Tenaga Kerja' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  return POST(request)
}
