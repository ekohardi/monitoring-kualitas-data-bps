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

function mapRow(row: Record<string, any>, fallbackIdx = 0) {
  const id = row.id ?? fallbackIdx + 1
  const assignmentId = str(row.assignment_id) || `KBLI-${id}`
  const index1 = str(row.index1)
  const namaUsaha = str(row.nama_usaha) || '-'
  const namaKomersial = str(row.nama_komersial)
  const kodeProvinsi = str(row.kode_provinsi)
  const kodeKabKota = str(row.kode_kab_kota)
  const kategoriAsal = str(row.kategori_asal)
  const kbliIsianPetugas = str(row.kbli_isian_petugas)
  const judulKbliAsal = str(row.judul_kbli_asal)
  const jenisError = str(row.jenis_error)
  const keteranganError = str(row.keterangan_error)
  const kegiatanUtama = str(row.kegiatan_utama) || '-'
  const produk = str(row.produk)
  const saran1Genai = str(row.saran_1_genai)
  const judulSaran1Genai = str(row.judul_saran_1_genai)
  const saran2Genai = str(row.saran_2_genai)
  const saran3Genai = str(row.saran_3_genai)
  const flagGenai = str(row.flag_genai)
  const kodeKbliMenurutKabKota = str(row.kode_kbli_menurut_kab_kota)
  const userName = str(row.user_name)
  const rawStatus = str(row.status_verifikasi)

  const isConfirmed = Boolean(
    kodeKbliMenurutKabKota ||
    (rawStatus && rawStatus.toLowerCase().includes('sudah'))
  )
  const statusVerifikasi = rawStatus || (isConfirmed ? 'Sudah Diverifikasi' : 'Belum Diverifikasi')

  let pilihanKonfirmasi = ''
  if (kodeKbliMenurutKabKota) {
    if (saran1Genai && kodeKbliMenurutKabKota === saran1Genai) {
      pilihanKonfirmasi = 'saran_1'
    } else if (saran2Genai && kodeKbliMenurutKabKota === saran2Genai) {
      pilihanKonfirmasi = 'saran_2'
    } else if (saran3Genai && kodeKbliMenurutKabKota === saran3Genai) {
      pilihanKonfirmasi = 'saran_3'
    } else {
      pilihanKonfirmasi = 'lainnya'
    }
  }

  return {
    id,
    assignmentId,
    index1,
    namaUsaha,
    namaKomersial,
    kodeProvinsi,
    kodeKabKota,
    kategoriAsal,
    kbliIsianPetugas,
    judulKbliAsal,
    jenisError,
    keteranganError,
    kegiatanUtama,
    produk,
    saran1Genai,
    judulSaran1Genai,
    saran2Genai,
    saran3Genai,
    flagGenai,
    statusVerifikasi,
    kodeKbliMenurutKabKota,
    userName,
    isConfirmed,
    pilihanKonfirmasi,
  }
}

// In-memory fallback store when DATABASE_URL is not configured
let memoryStore = initialSeedKonfirmasiKbli.map((item, idx) => mapRow({ ...item, id: idx + 1 }, idx))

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
  const statusParam = (searchParams.get('status') || '').trim()
  const userNameParam = (searchParams.get('userName') || searchParams.get('user_name') || '').trim()
  const offset = (page - 1) * pageSize

  const session = await auth.api.getSession({ headers: request.headers }).catch(() => null)
  const sessionUser = session?.user as Record<string, any> | undefined
  const resolvedRole = str(sessionUser?.role) || str(searchParams.get('loginRole'))
  const resolvedUsername = str(sessionUser?.username) || str(searchParams.get('loginUser'))
  const resolvedName = str(sessionUser?.name) || str(searchParams.get('loginName'))
  const isAdmin = resolvedRole.toLowerCase().includes('admin')
  const userKeys = Array.from(
    new Set([resolvedUsername, resolvedName].map(v => v.toLowerCase()).filter(Boolean))
  )

  try {
    if (process.env.DATABASE_URL) {
      await ensureTables()

      const baseConditions: string[] = []
      const baseParams: any[] = []

      if (!isAdmin) {
        if (userKeys.length > 0) {
          baseParams.push(userKeys)
          baseConditions.push(`LOWER(TRIM(COALESCE(user_name, ''))) = ANY($${baseParams.length}::text[])`)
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
          COALESCE(index1, '') ILIKE $${idx} OR
          COALESCE(nama_usaha, '') ILIKE $${idx} OR
          COALESCE(nama_komersial, '') ILIKE $${idx} OR
          COALESCE(kbli_isian_petugas, '') ILIKE $${idx} OR
          COALESCE(judul_kbli_asal, '') ILIKE $${idx} OR
          COALESCE(jenis_error, '') ILIKE $${idx} OR
          COALESCE(keterangan_error, '') ILIKE $${idx} OR
          COALESCE(kegiatan_utama, '') ILIKE $${idx} OR
          COALESCE(produk, '') ILIKE $${idx} OR
          COALESCE(saran_1_genai, '') ILIKE $${idx} OR
          COALESCE(judul_saran_1_genai, '') ILIKE $${idx} OR
          COALESCE(saran_2_genai, '') ILIKE $${idx} OR
          COALESCE(saran_3_genai, '') ILIKE $${idx} OR
          COALESCE(kode_kbli_menurut_kab_kota, '') ILIKE $${idx} OR
          COALESCE(user_name, '') ILIKE $${idx}
        )`)
      }

      if (statusParam) {
        const sLower = statusParam.toLowerCase()
        if (sLower.includes('sudah')) {
          whereConditions.push(`(
            COALESCE(TRIM(kode_kbli_menurut_kab_kota), '') != '' OR
            COALESCE(status_verifikasi, '') ILIKE '%sudah%'
          )`)
        } else if (sLower.includes('belum')) {
          whereConditions.push(`(
            COALESCE(TRIM(kode_kbli_menurut_kab_kota), '') = '' AND
            (status_verifikasi IS NULL OR status_verifikasi NOT ILIKE '%sudah%')
          )`)
        }
      }

      if (userNameParam && userNameParam.toLowerCase() !== 'semua' && userNameParam.toLowerCase() !== 'semua user') {
        params.push(userNameParam)
        whereConditions.push(`LOWER(TRIM(COALESCE(user_name, ''))) = LOWER(TRIM($${params.length}))`)
      }

      const baseWhereClause = baseConditions.length > 0 ? `WHERE ${baseConditions.join(' AND ')}` : ''
      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : ''

      const countSql = `SELECT COUNT(*) AS total FROM konfirmasi_kbli ${whereClause}`
      const statsSql = `
        SELECT
          COUNT(*) AS total_all,
          COUNT(*) FILTER (
            WHERE COALESCE(TRIM(kode_kbli_menurut_kab_kota), '') != ''
               OR COALESCE(status_verifikasi, '') ILIKE '%sudah%'
          ) AS sudah_count
        FROM konfirmasi_kbli
        ${baseWhereClause}
      `
      const userNamesSql = `
        SELECT DISTINCT TRIM(user_name) AS uname
        FROM konfirmasi_kbli
        ${baseWhereClause ? `${baseWhereClause} AND` : 'WHERE'} user_name IS NOT NULL AND TRIM(user_name) != '' AND TRIM(user_name) != '-'
        ORDER BY uname ASC
      `
      const dataSql = `
        SELECT
          id, assignment_id, index1, nama_usaha, nama_komersial,
          kode_provinsi, kode_kab_kota, kategori_asal,
          kbli_isian_petugas, judul_kbli_asal, jenis_error, keterangan_error,
          kegiatan_utama, produk,
          saran_1_genai, judul_saran_1_genai, saran_2_genai, saran_3_genai,
          flag_genai, status_verifikasi, kode_kbli_menurut_kab_kota, user_name,
          created_at, updated_at
        FROM konfirmasi_kbli
        ${whereClause}
        ORDER BY id ASC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}
      `

      const [countRes, statsRes, userNamesRes, dataRes] = await Promise.all([
        pool.query(countSql, params).catch(() => ({ rows: [{ total: '0' }] })),
        pool.query(statsSql, baseParams).catch(() => ({ rows: [{ total_all: '0', sudah_count: '0' }] })),
        pool.query(userNamesSql, baseParams).catch(() => ({ rows: [] })),
        pool.query(dataSql, [...params, pageSize, offset]).catch(() => ({ rows: [] })),
      ])

      const total = parseInt(countRes.rows[0]?.total || '0', 10)
      const totalAll = parseInt(statsRes.rows[0]?.total_all || '0', 10)
      const sudahCount = parseInt(statsRes.rows[0]?.sudah_count || '0', 10)
      const belumCount = Math.max(0, totalAll - sudahCount)
      const totalPages = Math.max(1, Math.ceil(total / pageSize))
      const userNames = userNamesRes.rows.map((r: any) => r.uname).filter(Boolean)
      const records = dataRes.rows.map((r, i) => mapRow(r, offset + i))

      return NextResponse.json({
        data: records,
        total,
        totalAll,
        sudahCount,
        belumCount,
        page,
        pageSize,
        totalPages,
        userNames,
        isAdmin,
        scopedUser: isAdmin ? null : (resolvedName || resolvedUsername || null),
      }, { headers })
    }
  } catch (error) {
    console.error('Error fetching konfirmasi_kbli:', error)
  }

  // Fallback in-memory response
  const scopedMemory = isAdmin
    ? memoryStore
    : userKeys.length > 0
      ? memoryStore.filter(item => userKeys.includes((item.userName || '').trim().toLowerCase()))
      : []

  let filtered = scopedMemory
  if (search) {
    const q = search.toLowerCase()
    filtered = filtered.filter(item =>
      [
        item.assignmentId,
        item.index1,
        item.namaUsaha,
        item.namaKomersial,
        item.kbliIsianPetugas,
        item.judulKbliAsal,
        item.jenisError,
        item.keteranganError,
        item.kegiatanUtama,
        item.produk,
        item.saran1Genai,
        item.judulSaran1Genai,
        item.saran2Genai,
        item.saran3Genai,
        item.kodeKbliMenurutKabKota,
        item.userName,
      ].some(v => (v || '').toLowerCase().includes(q))
    )
  }
  if (statusParam) {
    const sLower = statusParam.toLowerCase()
    if (sLower.includes('sudah')) {
      filtered = filtered.filter(i => i.isConfirmed)
    } else if (sLower.includes('belum')) {
      filtered = filtered.filter(i => !i.isConfirmed)
    }
  }
  if (userNameParam && userNameParam.toLowerCase() !== 'semua' && userNameParam.toLowerCase() !== 'semua user') {
    const uLower = userNameParam.toLowerCase()
    filtered = filtered.filter(i => (i.userName || '').trim().toLowerCase() === uLower)
  }

  const total = filtered.length
  const totalAll = scopedMemory.length
  const sudahCount = scopedMemory.filter(i => i.isConfirmed).length
  const belumCount = Math.max(0, totalAll - sudahCount)
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const userNames = Array.from(new Set(scopedMemory.map(i => i.userName).filter(v => v && v !== '-'))).sort()
  const paginated = filtered.slice(offset, offset + pageSize)

  return NextResponse.json({
    data: paginated,
    total,
    totalAll,
    sudahCount,
    belumCount,
    page,
    pageSize,
    totalPages,
    userNames,
    isAdmin,
    scopedUser: isAdmin ? null : (resolvedName || resolvedUsername || null),
  }, { headers })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action, rows, id, assignmentId, choice, kbliValue, confirmedBy } = body || {}

    // Bulk CSV import into konfirmasi_kbli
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
        const get = (keys: string[], maxLen?: number): string => {
          for (const k of keys) {
            const norm = k.toLowerCase().replace(/[^a-z0-9]/g, '')
            const val = map.get(norm)
            if (val !== undefined && val !== '') {
              return maxLen ? val.slice(0, maxLen) : val
            }
          }
          return ''
        }

        const aid = get(['assignment_id', 'assignmentid', 'id_assignment', 'kode_assignment', 'assignment'], 100)
        return {
          assignment_id: aid,
          index1: get(['index1', 'index_1', 'idx'], 100),
          nama_usaha: get(['nama_usaha', 'namausaha', 'nama', 'usaha']),
          nama_komersial: get(['nama_komersial', 'namakomersial', 'nama_di_prelist']),
          kode_provinsi: get(['kode_provinsi', 'kodeprovinsi', 'provinsi', 'kd_prov'], 10),
          kode_kab_kota: get(['kode_kab_kota', 'kodekabkota', 'kab_kota', 'kd_kab', 'kabupaten'], 10),
          kategori_asal: get(['kategori_asal', 'kategoriasal', 'kategori'], 20),
          kbli_isian_petugas: get(['kbli_isian_petugas', 'kbliisianpetugas', 'kbli_awal', 'kbli_akhir', 'kbli'], 20),
          judul_kbli_asal: get(['judul_kbli_asal', 'judulkbliasal', 'judul_kbli']),
          jenis_error: get(['jenis_error', 'jeniserror', 'error_type'], 100),
          keterangan_error: get(['keterangan_error', 'keteranganerror', 'keterangan', 'catatan']),
          kegiatan_utama: get(['kegiatan_utama', 'kegiatanutama', 'keg_utama', 'deskripsi']),
          produk: get(['produk', 'product', 'komoditas']),
          saran_1_genai: get(['saran_1_genai', 'saran1genai', 'saran_1', 'saran1'], 20),
          judul_saran_1_genai: get(['judul_saran_1_genai', 'judulsaran1genai', 'judul_saran_1']),
          saran_2_genai: get(['saran_2_genai', 'saran2genai', 'saran_2', 'saran2'], 20),
          saran_3_genai: get(['saran_3_genai', 'saran3genai', 'saran_3', 'saran3'], 20),
          flag_genai: get(['flag_genai', 'flaggenai', 'flag'], 50),
          status_verifikasi: get(['status_verifikasi', 'statusverifikasi', 'status'], 50) || 'Belum Diverifikasi',
          kode_kbli_menurut_kab_kota: get(['kode_kbli_menurut_kab_kota', 'kodekblimenurutkabkota', 'kbli_konfirmasi', 'perbaikan_kbli'], 20),
          user_name: get(['user_name', 'username', 'petugas', 'nama_petugas', 'user']),
        }
      }

      if (process.env.DATABASE_URL) {
        await ensureTables()

        for (const rawRow of rows) {
          const r = normalizeRow(rawRow)
          if (!r.assignment_id && !r.nama_usaha && !r.kegiatan_utama) continue

          let existingId: number | null = null
          if (r.assignment_id) {
            const existRes = await pool.query(
              `SELECT id FROM konfirmasi_kbli WHERE LOWER(TRIM(assignment_id)) = LOWER(TRIM($1)) LIMIT 1`,
              [r.assignment_id]
            )
            if (existRes.rows.length > 0) {
              existingId = existRes.rows[0].id
            }
          }

          if (existingId !== null) {
            await pool.query(
              `UPDATE konfirmasi_kbli SET
                index1 = COALESCE(NULLIF($1, ''), index1),
                nama_usaha = COALESCE(NULLIF($2, ''), nama_usaha),
                nama_komersial = COALESCE(NULLIF($3, ''), nama_komersial),
                kode_provinsi = COALESCE(NULLIF($4, ''), kode_provinsi),
                kode_kab_kota = COALESCE(NULLIF($5, ''), kode_kab_kota),
                kategori_asal = COALESCE(NULLIF($6, ''), kategori_asal),
                kbli_isian_petugas = COALESCE(NULLIF($7, ''), kbli_isian_petugas),
                judul_kbli_asal = COALESCE(NULLIF($8, ''), judul_kbli_asal),
                jenis_error = COALESCE(NULLIF($9, ''), jenis_error),
                keterangan_error = COALESCE(NULLIF($10, ''), keterangan_error),
                kegiatan_utama = COALESCE(NULLIF($11, ''), kegiatan_utama),
                produk = COALESCE(NULLIF($12, ''), produk),
                saran_1_genai = COALESCE(NULLIF($13, ''), saran_1_genai),
                judul_saran_1_genai = COALESCE(NULLIF($14, ''), judul_saran_1_genai),
                saran_2_genai = COALESCE(NULLIF($15, ''), saran_2_genai),
                saran_3_genai = COALESCE(NULLIF($16, ''), saran_3_genai),
                flag_genai = COALESCE(NULLIF($17, ''), flag_genai),
                status_verifikasi = COALESCE(NULLIF($18, ''), status_verifikasi),
                kode_kbli_menurut_kab_kota = COALESCE(NULLIF($19, ''), kode_kbli_menurut_kab_kota),
                user_name = COALESCE(NULLIF($20, ''), user_name),
                updated_at = CURRENT_TIMESTAMP
              WHERE id = $21`,
              [
                r.index1, r.nama_usaha, r.nama_komersial, r.kode_provinsi, r.kode_kab_kota,
                r.kategori_asal, r.kbli_isian_petugas, r.judul_kbli_asal, r.jenis_error, r.keterangan_error,
                r.kegiatan_utama, r.produk, r.saran_1_genai, r.judul_saran_1_genai, r.saran_2_genai,
                r.saran_3_genai, r.flag_genai, r.status_verifikasi, r.kode_kbli_menurut_kab_kota,
                r.user_name, existingId,
              ]
            )
            updatedCount++
          } else {
            await pool.query(
              `INSERT INTO konfirmasi_kbli (
                assignment_id, index1, nama_usaha, nama_komersial, kode_provinsi, kode_kab_kota,
                kategori_asal, kbli_isian_petugas, judul_kbli_asal, jenis_error, keterangan_error,
                kegiatan_utama, produk, saran_1_genai, judul_saran_1_genai, saran_2_genai, saran_3_genai,
                flag_genai, status_verifikasi, kode_kbli_menurut_kab_kota, user_name
              ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)`,
              [
                r.assignment_id, r.index1, r.nama_usaha, r.nama_komersial, r.kode_provinsi, r.kode_kab_kota,
                r.kategori_asal, r.kbli_isian_petugas, r.judul_kbli_asal, r.jenis_error, r.keterangan_error,
                r.kegiatan_utama, r.produk, r.saran_1_genai, r.judul_saran_1_genai, r.saran_2_genai,
                r.saran_3_genai, r.flag_genai, r.status_verifikasi, r.kode_kbli_menurut_kab_kota,
                r.user_name,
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
            [initials, actor, `Mengimpor ${importedCount} baris CSV ke tabel konfirmasi_kbli (${createdCount} baru, ${updatedCount} diperbarui)`]
          ).catch(() => null)
        }

        return NextResponse.json({ ok: true, importedCount, createdCount, updatedCount })
      }

      // In-memory fallback import
      for (const rawRow of rows) {
        const r = normalizeRow(rawRow)
        if (!r.assignment_id && !r.nama_usaha && !r.kegiatan_utama) continue
        const existingIdx = r.assignment_id
          ? memoryStore.findIndex(item => item.assignmentId.toLowerCase() === r.assignment_id.toLowerCase())
          : -1

        if (existingIdx >= 0) {
          const prev = memoryStore[existingIdx]
          memoryStore[existingIdx] = mapRow({
            id: prev.id,
            assignment_id: r.assignment_id || prev.assignmentId,
            index1: r.index1 || prev.index1,
            nama_usaha: r.nama_usaha || prev.namaUsaha,
            nama_komersial: r.nama_komersial || prev.namaKomersial,
            kode_provinsi: r.kode_provinsi || prev.kodeProvinsi,
            kode_kab_kota: r.kode_kab_kota || prev.kodeKabKota,
            kategori_asal: r.kategori_asal || prev.kategoriAsal,
            kbli_isian_petugas: r.kbli_isian_petugas || prev.kbliIsianPetugas,
            judul_kbli_asal: r.judul_kbli_asal || prev.judulKbliAsal,
            jenis_error: r.jenis_error || prev.jenisError,
            keterangan_error: r.keterangan_error || prev.keteranganError,
            kegiatan_utama: r.kegiatan_utama || prev.kegiatanUtama,
            produk: r.produk || prev.produk,
            saran_1_genai: r.saran_1_genai || prev.saran1Genai,
            judul_saran_1_genai: r.judul_saran_1_genai || prev.judulSaran1Genai,
            saran_2_genai: r.saran_2_genai || prev.saran2Genai,
            saran_3_genai: r.saran_3_genai || prev.saran3Genai,
            flag_genai: r.flag_genai || prev.flagGenai,
            status_verifikasi: r.status_verifikasi || prev.statusVerifikasi,
            kode_kbli_menurut_kab_kota: r.kode_kbli_menurut_kab_kota || prev.kodeKbliMenurutKabKota,
            user_name: r.user_name || prev.userName,
          })
          updatedCount++
        } else {
          const nextId = memoryStore.reduce((m, x) => Math.max(m, x.id), 0) + 1
          memoryStore.push(mapRow({ ...r, id: nextId }))
          createdCount++
        }
        importedCount++
      }

      return NextResponse.json({ ok: true, importedCount, createdCount, updatedCount })
    }

    if (!id && !assignmentId) {
      return NextResponse.json({ error: 'ID atau assignmentId wajib diisi' }, { status: 400 })
    }

    const validChoices = ['saran_1', 'saran_2', 'saran_3', 'lainnya'] as const
    if (!validChoices.includes(choice)) {
      return NextResponse.json({ error: 'Pilihan konfirmasi tidak valid' }, { status: 400 })
    }

    const cleanValue = str(kbliValue).slice(0, 20)
    if (choice === 'lainnya' && !cleanValue) {
      return NextResponse.json({ error: 'Kode KBLI (format teks) wajib diisi untuk pilihan Lainnya' }, { status: 400 })
    }

    const actor = str(confirmedBy) || 'Petugas'

    if (process.env.DATABASE_URL) {
      await ensureTables()

      let resolvedValue = cleanValue
      if (!resolvedValue && choice !== 'lainnya') {
        const colMap: Record<'saran_1' | 'saran_2' | 'saran_3', string> = {
          saran_1: 'saran_1_genai',
          saran_2: 'saran_2_genai',
          saran_3: 'saran_3_genai',
        }
        const colName = colMap[choice as 'saran_1' | 'saran_2' | 'saran_3']
        const existingRes = id
          ? await pool.query(`SELECT ${colName} FROM konfirmasi_kbli WHERE id = $1`, [id])
          : await pool.query(`SELECT ${colName} FROM konfirmasi_kbli WHERE LOWER(TRIM(assignment_id)) = LOWER(TRIM($1))`, [assignmentId])
        resolvedValue = str(existingRes.rows[0]?.[colName]).slice(0, 20)
      }

      if (!resolvedValue) {
        return NextResponse.json({ error: 'Nilai kode KBLI tidak tersedia untuk pilihan ini' }, { status: 400 })
      }

      const updateSql = id
        ? `
          UPDATE konfirmasi_kbli
          SET kode_kbli_menurut_kab_kota = $1,
              status_verifikasi = 'Sudah Diverifikasi',
              updated_at = CURRENT_TIMESTAMP
          WHERE id = $2
          RETURNING *
        `
        : `
          UPDATE konfirmasi_kbli
          SET kode_kbli_menurut_kab_kota = $1,
              status_verifikasi = 'Sudah Diverifikasi',
              updated_at = CURRENT_TIMESTAMP
          WHERE LOWER(TRIM(assignment_id)) = LOWER(TRIM($2))
          RETURNING *
        `

      const targetKey = id ?? assignmentId
      const updateRes = await pool.query(updateSql, [resolvedValue, targetKey])

      if (updateRes.rows.length === 0) {
        return NextResponse.json({ error: 'Data konfirmasi KBLI tidak ditemukan' }, { status: 404 })
      }

      const updatedItem = mapRow(updateRes.rows[0])

      const initials = actor
        .split(/\s+/)
        .filter(Boolean)
        .map(w => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'PT'
      await pool.query(
        `INSERT INTO activity_logs (user_initials, user_name, action_text) VALUES ($1, $2, $3)`,
        [
          initials,
          actor,
          `Konfirmasi KBLI ${updatedItem.namaUsaha} (${updatedItem.assignmentId}) → ${resolvedValue}`,
        ]
      ).catch(() => null)

      return NextResponse.json({ ok: true, item: updatedItem })
    }

    // In-memory fallback
    let updated: ReturnType<typeof mapRow> | null = null
    memoryStore = memoryStore.map(item => {
      const match = id ? item.id === id : item.assignmentId.toLowerCase() === String(assignmentId).toLowerCase()
      if (!match) return item
      const fallbackVal =
        choice === 'saran_1' ? item.saran1Genai :
        choice === 'saran_2' ? item.saran2Genai :
        choice === 'saran_3' ? item.saran3Genai :
        cleanValue
      const finalCode = (cleanValue || fallbackVal).slice(0, 20)
      updated = {
        ...item,
        kodeKbliMenurutKabKota: finalCode,
        statusVerifikasi: 'Sudah Diverifikasi',
        isConfirmed: true,
        pilihanKonfirmasi: choice,
      }
      return updated
    })

    if (!updated) {
      return NextResponse.json({ error: 'Data konfirmasi KBLI tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json({ ok: true, item: updated })
  } catch (error) {
    console.error('Error updating konfirmasi_kbli:', error)
    return NextResponse.json({ error: 'Gagal menyimpan konfirmasi KBLI' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  return POST(request)
}
