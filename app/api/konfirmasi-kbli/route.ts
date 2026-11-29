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
  const offset = (page - 1) * pageSize

  try {
    if (process.env.DATABASE_URL) {
      await ensureTables()

      const whereConditions: string[] = []
      const params: any[] = []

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
          COALESCE(kode_kbli_menurut_kab_kota, '') ILIKE $${idx}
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
      `
      const dataSql = `
        SELECT
          id, assignment_id, index1, nama_usaha, nama_komersial,
          kode_provinsi, kode_kab_kota, kategori_asal,
          kbli_isian_petugas, judul_kbli_asal, jenis_error, keterangan_error,
          kegiatan_utama, produk,
          saran_1_genai, judul_saran_1_genai, saran_2_genai, saran_3_genai,
          flag_genai, status_verifikasi, kode_kbli_menurut_kab_kota,
          created_at, updated_at
        FROM konfirmasi_kbli
        ${whereClause}
        ORDER BY id ASC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}
      `

      const [countRes, statsRes, dataRes] = await Promise.all([
        pool.query(countSql, params).catch(() => ({ rows: [{ total: '0' }] })),
        pool.query(statsSql).catch(() => ({ rows: [{ total_all: '0', sudah_count: '0' }] })),
        pool.query(dataSql, [...params, pageSize, offset]).catch(() => ({ rows: [] })),
      ])

      const total = parseInt(countRes.rows[0]?.total || '0', 10)
      const totalAll = parseInt(statsRes.rows[0]?.total_all || '0', 10)
      const sudahCount = parseInt(statsRes.rows[0]?.sudah_count || '0', 10)
      const belumCount = Math.max(0, totalAll - sudahCount)
      const totalPages = Math.max(1, Math.ceil(total / pageSize))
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
      }, { headers })
    }
  } catch (error) {
    console.error('Error fetching konfirmasi_kbli:', error)
  }

  // Fallback in-memory response
  let filtered = memoryStore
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

  const total = filtered.length
  const totalAll = memoryStore.length
  const sudahCount = memoryStore.filter(i => i.isConfirmed).length
  const belumCount = Math.max(0, totalAll - sudahCount)
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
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
  }, { headers })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { id, assignmentId, choice, kbliValue, confirmedBy } = body || {}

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
