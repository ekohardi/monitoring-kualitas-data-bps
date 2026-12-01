import { auth } from '@/lib/auth'
import { pool } from '@/lib/db'
import { ensureTables } from '@/lib/db/ensure-tables'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

function str(val: any): string {
  if (val === undefined || val === null) return ''
  return String(val).trim()
}

async function verifyAdmin(request: Request, fallbackRole?: string) {
  const session = await auth.api.getSession({ headers: request.headers }).catch(() => null)
  const sessionUser = session?.user as Record<string, any> | undefined
  const role = str(sessionUser?.role) || str(fallbackRole)
  const isAdmin = role.toLowerCase().includes('admin')
  return {
    isAdmin,
    actorName: str(sessionUser?.name) || str(sessionUser?.username) || 'Administrator',
    actorId: str(sessionUser?.id),
  }
}

export async function GET(request: Request) {
  const headers = {
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  }

  const { searchParams } = new URL(request.url)
  const { isAdmin } = await verifyAdmin(request, searchParams.get('loginRole') || '')

  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403, headers })
  }

  try {
    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ data: [], pendingCount: 0, activeCount: 0, rejectedCount: 0 }, { headers })
    }

    await ensureTables()

    const res = await pool.query(`
      SELECT
        u.id,
        u.name,
        u.email,
        u.username,
        u.role,
        u.bidang,
        COALESCE(u.account_status, 'Aktif') AS account_status,
        u.image,
        u."createdAt" AS created_at,
        COALESCE(MAX(a."providerId"), 'credential') AS provider_id
      FROM "user" u
      LEFT JOIN "account" a ON a."userId" = u.id
      GROUP BY u.id, u.name, u.email, u.username, u.role, u.bidang, u.account_status, u.image, u."createdAt"
      ORDER BY
        CASE COALESCE(u.account_status, 'Aktif')
          WHEN 'Pending' THEN 0
          WHEN 'Ditolak' THEN 1
          WHEN 'Nonaktif' THEN 2
          ELSE 3
        END ASC,
        u."createdAt" DESC
    `)

    const rows = (res.rows || []).map(r => ({
      id: r.id,
      name: str(r.name),
      email: str(r.email),
      username: str(r.username) || (str(r.email) ? str(r.email).split('@')[0] : ''),
      role: str(r.role) || 'Petugas Lapangan',
      bidang: str(r.bidang) || 'Distribusi',
      accountStatus: str(r.account_status) || 'Aktif',
      image: str(r.image),
      providerId: str(r.provider_id) || 'credential',
      createdAt: r.created_at ? new Date(r.created_at).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) : '-',
    }))

    const pendingCount = rows.filter(r => r.accountStatus === 'Pending').length
    const activeCount = rows.filter(r => r.accountStatus === 'Aktif').length
    const rejectedCount = rows.filter(r => r.accountStatus === 'Ditolak' || r.accountStatus === 'Nonaktif').length

    return NextResponse.json(
      {
        data: rows,
        pendingCount,
        activeCount,
        rejectedCount,
      },
      { headers }
    )
  } catch (error) {
    console.error('Failed to fetch user activation requests:', error)
    return NextResponse.json({ error: 'Gagal memuat daftar aktivasi pengguna' }, { status: 500, headers })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { userId, action, role, bidang, username, loginRole } = body || {}
    const { isAdmin, actorName, actorId } = await verifyAdmin(request, loginRole)

    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    if (!userId || !['approve', 'reject', 'deactivate'].includes(action)) {
      return NextResponse.json({ error: 'Parameter userId dan action tidak valid' }, { status: 400 })
    }

    if (actorId && userId === actorId && action !== 'approve') {
      return NextResponse.json({ error: 'Akun administrator yang sedang aktif tidak dapat dinonaktifkan.' }, { status: 400 })
    }

    await ensureTables()

    const newStatus =
      action === 'approve' ? 'Aktif' :
      action === 'reject' ? 'Ditolak' :
      'Nonaktif'

    const cleanUsername = str(username)
    const cleanRole = str(role)
    const cleanBidang = str(bidang)

    const updateRes = await pool.query(
      `UPDATE "user"
       SET account_status = $1,
           role = COALESCE(NULLIF($2, ''), role),
           bidang = COALESCE(NULLIF($3, ''), bidang),
           username = COALESCE(NULLIF($4, ''), username),
           "updatedAt" = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING id, name, email, username, role, bidang, account_status`,
      [newStatus, cleanRole, cleanBidang, cleanUsername, String(userId)]
    )

    if (updateRes.rows.length === 0) {
      return NextResponse.json({ error: 'Pengguna tidak ditemukan' }, { status: 404 })
    }

    const updated = updateRes.rows[0]
    const initials = actorName.split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'AD'
    await pool.query(
      `INSERT INTO activity_logs (user_initials, user_name, action_text) VALUES ($1, $2, $3)`,
      [
        initials,
        actorName,
        `${action === 'approve' ? 'Mengaktifkan' : action === 'reject' ? 'Menolak' : 'Menonaktifkan'} akun ${updated.name || updated.email} (${newStatus})`,
      ]
    ).catch(() => null)

    return NextResponse.json({
      ok: true,
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        username: updated.username,
        role: updated.role,
        bidang: updated.bidang,
        accountStatus: updated.account_status,
      },
    })
  } catch (error: any) {
    console.error('Error updating user activation:', error)
    if (error?.code === '23505') {
      return NextResponse.json({ error: 'Username sudah digunakan oleh akun lain.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Gagal memperbarui status aktivasi akun' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  return POST(request)
}
