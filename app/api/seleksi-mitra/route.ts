import { pool as mainPool } from '@/lib/db'
import { getMitraDb, initialSeedMitra } from '@/lib/db/mitra'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

function str(val: any): string {
  if (val === undefined || val === null) return ''
  return String(val).trim()
}

function toBool(val: any): boolean {
  if (typeof val === 'boolean') return val
  if (typeof val === 'number') return val === 1
  const s = String(val ?? '').trim().toLowerCase()
  return s === 'true' || s === '1' || s === 't' || s === 'yes' || s === 'ya'
}

function mapRow(row: Record<string, any>, fallbackIdx = 0) {
  return {
    no: row.no ?? fallbackIdx + 1,
    namaLengkap: str(row.nama_lengkap) || '-',
    nik: str(row.nik) || '-',
    provinsi: str(row.provinsi) || '-',
    kabupatenKota: str(row.kabupaten_kota) || '-',
    kecamatan: str(row.kecamatan) || '-',
    desaKelurahan: str(row.desa_kelurahan) || '-',
    detailAlamat: str(row.detail_alamat) || '-',
    email: str(row.email) || '-',
    noTelepon: str(row.no_telepon) || '-',
    statusRoster: str(row.status_roster) || '-',
    statusUndangan: str(row.status_undangan) || '-',
    statusAkun: str(row.status_akun) || '-',
    provenanceTransfer: str(row.provenance_transfer) || '-',
    alasanPermintaan: str(row.alasan_permintaan) || '-',
    sosial: toBool(row.sosial),
    produksi: toBool(row.produksi),
    distribusi: toBool(row.distribusi),
    neraca: toBool(row.neraca),
    epss: toBool(row.epss),
    plsUmum: toBool(row.pls_umum),
  }
}

let memoryStore = initialSeedMitra.map((item, idx) => mapRow(item, idx))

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
  const kecamatanParam = (searchParams.get('kecamatan') || '').trim()
  const statusRosterParam = (searchParams.get('statusRoster') || '').trim()
  const bidangParam = (searchParams.get('bidang') || '').trim().toLowerCase()
  const offset = (page - 1) * pageSize

  try {
    const dbConn = await getMitraDb()
    if (dbConn) {
      const { pool, isBooleanCols } = dbConn
      const whereConditions: string[] = []
      const params: any[] = []

      if (search) {
        params.push(`%${search}%`)
        const idx = params.length
        whereConditions.push(`(
          COALESCE(nama_lengkap, '') ILIKE $${idx} OR
          COALESCE(nik, '') ILIKE $${idx} OR
          COALESCE(kecamatan, '') ILIKE $${idx} OR
          COALESCE(desa_kelurahan, '') ILIKE $${idx} OR
          COALESCE(email, '') ILIKE $${idx} OR
          COALESCE(no_telepon, '') ILIKE $${idx} OR
          COALESCE(status_roster, '') ILIKE $${idx} OR
          COALESCE(detail_alamat, '') ILIKE $${idx}
        )`)
      }

      if (kecamatanParam && kecamatanParam.toLowerCase() !== 'semua') {
        params.push(kecamatanParam)
        whereConditions.push(`LOWER(TRIM(COALESCE(kecamatan, ''))) = LOWER(TRIM($${params.length}))`)
      }

      if (statusRosterParam && statusRosterParam.toLowerCase() !== 'semua') {
        params.push(statusRosterParam)
        whereConditions.push(`LOWER(TRIM(COALESCE(status_roster, ''))) = LOWER(TRIM($${params.length}))`)
      }

      const trueExpr = (col: string) =>
        isBooleanCols ? `COALESCE(${col}, FALSE) = TRUE` : `COALESCE(${col}::text, '') IN ('1', 'true', 't')`

      const validBidangCols = ['sosial', 'produksi', 'distribusi', 'neraca', 'epss', 'pls_umum']
      if (validBidangCols.includes(bidangParam)) {
        whereConditions.push(trueExpr(bidangParam))
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : ''

      const countSql = `SELECT COUNT(*) AS total FROM pendaftaran_mitra ${whereClause}`
      const statsSql = `
        SELECT
          COUNT(*) AS total_all,
          COUNT(*) FILTER (WHERE ${trueExpr('sosial')}) AS sosial_count,
          COUNT(*) FILTER (WHERE ${trueExpr('produksi')}) AS produksi_count,
          COUNT(*) FILTER (WHERE ${trueExpr('distribusi')}) AS distribusi_count,
          COUNT(*) FILTER (WHERE ${trueExpr('neraca')}) AS neraca_count,
          COUNT(*) FILTER (WHERE ${trueExpr('epss')}) AS epss_count,
          COUNT(*) FILTER (WHERE ${trueExpr('pls_umum')}) AS pls_umum_count
        FROM pendaftaran_mitra
      `
      const kecSql = `SELECT DISTINCT TRIM(kecamatan) AS v FROM pendaftaran_mitra WHERE kecamatan IS NOT NULL AND TRIM(kecamatan) != '' AND TRIM(kecamatan) != '-' ORDER BY v ASC`
      const rosterSql = `SELECT DISTINCT TRIM(status_roster) AS v FROM pendaftaran_mitra WHERE status_roster IS NOT NULL AND TRIM(status_roster) != '' AND TRIM(status_roster) != '-' ORDER BY v ASC`
      const dataSql = `
        SELECT *
        FROM pendaftaran_mitra
        ${whereClause}
        ORDER BY no ASC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}
      `

      const [countRes, statsRes, kecRes, rosterRes, dataRes] = await Promise.all([
        pool.query(countSql, params).catch(() => ({ rows: [{ total: '0' }] })),
        pool.query(statsSql).catch(() => ({ rows: [{}] })),
        pool.query(kecSql).catch(() => ({ rows: [] })),
        pool.query(rosterSql).catch(() => ({ rows: [] })),
        pool.query(dataSql, [...params, pageSize, offset]).catch(() => ({ rows: [] })),
      ])

      const total = parseInt(countRes.rows[0]?.total || '0', 10)
      const sRow = statsRes.rows[0] || {}
      const totalAll = parseInt(sRow.total_all || '0', 10)
      const totalPages = Math.max(1, Math.ceil(total / pageSize))

      return NextResponse.json(
        {
          data: dataRes.rows.map((r, i) => mapRow(r, offset + i)),
          total,
          totalAll,
          summary: {
            totalAll,
            sosial: parseInt(sRow.sosial_count || '0', 10),
            produksi: parseInt(sRow.produksi_count || '0', 10),
            distribusi: parseInt(sRow.distribusi_count || '0', 10),
            neraca: parseInt(sRow.neraca_count || '0', 10),
            epss: parseInt(sRow.epss_count || '0', 10),
            plsUmum: parseInt(sRow.pls_umum_count || '0', 10),
          },
          page,
          pageSize,
          totalPages,
          kecamatanList: kecRes.rows.map((r: any) => r.v).filter(Boolean),
          statusRosterList: rosterRes.rows.map((r: any) => r.v).filter(Boolean),
        },
        { headers }
      )
    }
  } catch (error) {
    console.error('Error fetching pendaftaran_mitra:', error)
  }

  // Fallback in-memory response
  let filtered = memoryStore
  if (search) {
    const q = search.toLowerCase()
    filtered = filtered.filter(item =>
      [item.namaLengkap, item.nik, item.kecamatan, item.desaKelurahan, item.email, item.noTelepon, item.statusRoster, item.detailAlamat]
        .some(v => (v || '').toLowerCase().includes(q))
    )
  }
  if (kecamatanParam && kecamatanParam.toLowerCase() !== 'semua') {
    filtered = filtered.filter(i => i.kecamatan.toLowerCase() === kecamatanParam.toLowerCase())
  }
  if (statusRosterParam && statusRosterParam.toLowerCase() !== 'semua') {
    filtered = filtered.filter(i => i.statusRoster.toLowerCase() === statusRosterParam.toLowerCase())
  }
  if (bidangParam === 'sosial') filtered = filtered.filter(i => i.sosial)
  else if (bidangParam === 'produksi') filtered = filtered.filter(i => i.produksi)
  else if (bidangParam === 'distribusi') filtered = filtered.filter(i => i.distribusi)
  else if (bidangParam === 'neraca') filtered = filtered.filter(i => i.neraca)
  else if (bidangParam === 'epss') filtered = filtered.filter(i => i.epss)
  else if (bidangParam === 'pls_umum') filtered = filtered.filter(i => i.plsUmum)

  const total = filtered.length
  const totalAll = memoryStore.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return NextResponse.json(
    {
      data: filtered.slice(offset, offset + pageSize),
      total,
      totalAll,
      summary: {
        totalAll,
        sosial: memoryStore.filter(i => i.sosial).length,
        produksi: memoryStore.filter(i => i.produksi).length,
        distribusi: memoryStore.filter(i => i.distribusi).length,
        neraca: memoryStore.filter(i => i.neraca).length,
        epss: memoryStore.filter(i => i.epss).length,
        plsUmum: memoryStore.filter(i => i.plsUmum).length,
      },
      page,
      pageSize,
      totalPages,
      kecamatanList: Array.from(new Set(memoryStore.map(i => i.kecamatan).filter(v => v && v !== '-'))).sort(),
      statusRosterList: Array.from(new Set(memoryStore.map(i => i.statusRoster).filter(v => v && v !== '-'))).sort(),
    },
    { headers }
  )
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action, rows, no, nik, sosial, produksi, distribusi, neraca, epss, plsUmum, confirmedBy } = body || {}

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

        const rawNik = get(['nik'], 16).replace(/\s+/g, '')
        const rawEmail = get(['email'], 255)
        return {
          nama_lengkap: get(['nama_lengkap', 'namalengkap', 'nama'], 255),
          nik: rawNik,
          provinsi: get(['provinsi'], 100),
          kabupaten_kota: get(['kabupaten_kota', 'kabupatenkota', 'kab_kota', 'kabupaten'], 100),
          kecamatan: get(['kecamatan', 'kec'], 100),
          desa_kelurahan: get(['desa_kelurahan', 'desakelurahan', 'desa', 'kelurahan'], 100),
          detail_alamat: get(['detail_alamat', 'detailalamat', 'alamat']),
          email: rawEmail || null,
          no_telepon: get(['no_telepon', 'notelepon', 'telepon', 'hp', 'no_hp'], 25),
          status_roster: get(['status_roster', 'statusroster'], 50),
          status_undangan: get(['status_undangan', 'statusundangan'], 50),
          status_akun: get(['status_akun', 'statusakun'], 50),
          provenance_transfer: get(['provenance_transfer', 'provenancetransfer'], 100),
          alasan_permintaan: get(['alasan_permintaan', 'alasanpermintaan', 'alasan']),
        }
      }

      const dbConn = await getMitraDb()
      if (dbConn) {
        const { pool } = dbConn

        for (const rawRow of rows) {
          const r = normalizeRow(rawRow)
          if (!r.nama_lengkap || !r.nik) continue

          const existRes = await pool.query(
            `SELECT no FROM pendaftaran_mitra WHERE TRIM(nik) = TRIM($1) LIMIT 1`,
            [r.nik]
          )

          if (existRes.rows.length > 0) {
            await pool.query(
              `UPDATE pendaftaran_mitra SET
                nama_lengkap = COALESCE(NULLIF($1, ''), nama_lengkap),
                provinsi = COALESCE(NULLIF($2, ''), provinsi),
                kabupaten_kota = COALESCE(NULLIF($3, ''), kabupaten_kota),
                kecamatan = COALESCE(NULLIF($4, ''), kecamatan),
                desa_kelurahan = COALESCE(NULLIF($5, ''), desa_kelurahan),
                detail_alamat = COALESCE(NULLIF($6, ''), detail_alamat),
                email = COALESCE($7, email),
                no_telepon = COALESCE(NULLIF($8, ''), no_telepon),
                status_roster = COALESCE(NULLIF($9, ''), status_roster),
                status_undangan = COALESCE(NULLIF($10, ''), status_undangan),
                status_akun = COALESCE(NULLIF($11, ''), status_akun),
                provenance_transfer = COALESCE(NULLIF($12, ''), provenance_transfer),
                alasan_permintaan = COALESCE(NULLIF($13, ''), alasan_permintaan)
              WHERE TRIM(nik) = TRIM($14)`,
              [
                r.nama_lengkap, r.provinsi, r.kabupaten_kota, r.kecamatan, r.desa_kelurahan,
                r.detail_alamat, r.email, r.no_telepon, r.status_roster, r.status_undangan,
                r.status_akun, r.provenance_transfer, r.alasan_permintaan, r.nik,
              ]
            )
            updatedCount++
          } else {
            await pool.query(
              `INSERT INTO pendaftaran_mitra (
                nama_lengkap, nik, provinsi, kabupaten_kota, kecamatan, desa_kelurahan,
                detail_alamat, email, no_telepon, status_roster, status_undangan,
                status_akun, provenance_transfer, alasan_permintaan
              ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
              ON CONFLICT (nik) DO NOTHING`,
              [
                r.nama_lengkap, r.nik, r.provinsi, r.kabupaten_kota, r.kecamatan, r.desa_kelurahan,
                r.detail_alamat, r.email, r.no_telepon, r.status_roster, r.status_undangan,
                r.status_akun, r.provenance_transfer, r.alasan_permintaan,
              ]
            )
            createdCount++
          }
          importedCount++
        }

        if (process.env.DATABASE_URL && importedCount > 0) {
          const actor = str(confirmedBy) || 'Petugas'
          const initials = actor.split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'PT'
          await mainPool.query(
            `INSERT INTO activity_logs (user_initials, user_name, action_text) VALUES ($1, $2, $3)`,
            [initials, actor, `Mengimpor ${importedCount} baris CSV ke pendaftaran_mitra (${createdCount} baru, ${updatedCount} diperbarui)`]
          ).catch(() => null)
        }

        return NextResponse.json({ ok: true, importedCount, createdCount, updatedCount })
      }

      // In-memory import
      for (const rawRow of rows) {
        const r = normalizeRow(rawRow)
        if (!r.nama_lengkap || !r.nik) continue
        const existingIdx = memoryStore.findIndex(m => m.nik === r.nik)
        if (existingIdx >= 0) {
          const prev = memoryStore[existingIdx]
          memoryStore[existingIdx] = {
            ...prev,
            namaLengkap: r.nama_lengkap || prev.namaLengkap,
            provinsi: r.provinsi || prev.provinsi,
            kabupatenKota: r.kabupaten_kota || prev.kabupatenKota,
            kecamatan: r.kecamatan || prev.kecamatan,
            desaKelurahan: r.desa_kelurahan || prev.desaKelurahan,
            detailAlamat: r.detail_alamat || prev.detailAlamat,
            email: r.email || prev.email,
            noTelepon: r.no_telepon || prev.noTelepon,
            statusRoster: r.status_roster || prev.statusRoster,
            statusUndangan: r.status_undangan || prev.statusUndangan,
            statusAkun: r.status_akun || prev.statusAkun,
            provenanceTransfer: r.provenance_transfer || prev.provenanceTransfer,
            alasanPermintaan: r.alasan_permintaan || prev.alasanPermintaan,
          }
          updatedCount++
        } else {
          const nextNo = memoryStore.reduce((m, x) => Math.max(m, x.no), 0) + 1
          memoryStore.push(mapRow({ ...r, no: nextNo }))
          createdCount++
        }
        importedCount++
      }

      return NextResponse.json({ ok: true, importedCount, createdCount, updatedCount })
    }

    // Update checklist selection for a mitra row (sosial, produksi, distribusi, neraca, epss, pls_umum)
    if (!no && !nik) {
      return NextResponse.json({ error: 'Nomor (no) atau NIK wajib diisi' }, { status: 400 })
    }

    const dbConn = await getMitraDb()
    if (dbConn) {
      const { pool, isBooleanCols } = dbConn
      const encodeVal = (v: any) => {
        const b = toBool(v)
        return isBooleanCols ? b : (b ? '1' : '0')
      }

      const vals = [
        encodeVal(sosial),
        encodeVal(produksi),
        encodeVal(distribusi),
        encodeVal(neraca),
        encodeVal(epss),
        encodeVal(plsUmum),
      ]

      const res = no
        ? await pool.query(
            `UPDATE pendaftaran_mitra
             SET sosial = $1, produksi = $2, distribusi = $3, neraca = $4, epss = $5, pls_umum = $6
             WHERE no = $7
             RETURNING *`,
            [...vals, no]
          )
        : await pool.query(
            `UPDATE pendaftaran_mitra
             SET sosial = $1, produksi = $2, distribusi = $3, neraca = $4, epss = $5, pls_umum = $6
             WHERE TRIM(nik) = TRIM($7)
             RETURNING *`,
            [...vals, str(nik)]
          )

      if (res.rows.length === 0) {
        return NextResponse.json({ error: 'Data mitra tidak ditemukan' }, { status: 404 })
      }

      return NextResponse.json({ ok: true, item: mapRow(res.rows[0]) })
    }

    // In-memory update
    let updated: ReturnType<typeof mapRow> | null = null
    memoryStore = memoryStore.map(m => {
      const match = no ? m.no === no : m.nik === str(nik)
      if (!match) return m
      updated = {
        ...m,
        sosial: toBool(sosial),
        produksi: toBool(produksi),
        distribusi: toBool(distribusi),
        neraca: toBool(neraca),
        epss: toBool(epss),
        plsUmum: toBool(plsUmum),
      }
      return updated
    })

    if (!updated) {
      return NextResponse.json({ error: 'Data mitra tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json({ ok: true, item: updated })
  } catch (error: any) {
    console.error('Error updating pendaftaran_mitra:', error)
    return NextResponse.json({ error: error?.message || 'Gagal menyimpan data seleksi mitra' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  return POST(request)
}
