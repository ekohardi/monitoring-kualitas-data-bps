import { auth } from '@/lib/auth'
import { db, pool } from '@/lib/db'
import { user } from '@/lib/db/schema'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { asc, eq } from 'drizzle-orm'

async function adminSession(fallbackRole?: string) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null)
  const role = String(session?.user?.role || fallbackRole || '')
  if (!role.toLowerCase().includes('admin')) return null
  return {
    userId: session?.user?.id || '',
    role,
  }
}

function parseMenus(raw: string | null | undefined): string[] | null {
  if (!raw || !raw.trim()) return null
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.map(String) : null
  } catch {
    return null
  }
}

export async function GET(request: Request) {
  const loginRole = new URL(request.url).searchParams.get('loginRole') || ''
  if (!await adminSession(loginRole)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  await pool.query(`ALTER TABLE "user" ADD COLUMN IF NOT EXISTS allowed_menus TEXT`).catch(() => null)

  const users = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      username: user.username,
      role: user.role,
      bidang: user.bidang,
      accountStatus: user.accountStatus,
      allowedMenus: user.allowedMenus,
      createdAt: user.createdAt,
    })
    .from(user)
    .orderBy(asc(user.name))

  return NextResponse.json(
    users.map(u => ({
      ...u,
      allowedMenus: parseMenus(u.allowedMenus),
    }))
  )
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null)
  const { id, allowedMenus, role, bidang, name, username, loginRole } = body || {}

  if (!await adminSession(loginRole)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!id) {
    return NextResponse.json({ error: 'ID pengguna wajib diisi' }, { status: 400 })
  }

  await pool.query(`ALTER TABLE "user" ADD COLUMN IF NOT EXISTS allowed_menus TEXT`).catch(() => null)

  const menusValue =
    allowedMenus === null
      ? null
      : Array.isArray(allowedMenus)
      ? JSON.stringify(allowedMenus.map(String))
      : undefined

  const res = await pool.query(
    `UPDATE "user"
     SET allowed_menus = CASE WHEN $1::boolean THEN $2 ELSE allowed_menus END,
         role = COALESCE(NULLIF($3, ''), role),
         bidang = COALESCE(NULLIF($4, ''), bidang),
         name = COALESCE(NULLIF($5, ''), name),
         username = COALESCE(NULLIF($6, ''), username),
         "updatedAt" = CURRENT_TIMESTAMP
     WHERE id = $7
     RETURNING id, name, email, username, role, bidang, account_status, allowed_menus`,
    [
      menusValue !== undefined,
      menusValue ?? null,
      String(role || '').trim(),
      String(bidang || '').trim(),
      String(name || '').trim(),
      String(username || '').trim(),
      String(id),
    ]
  )

  if (res.rows.length === 0) {
    return NextResponse.json({ error: 'Pengguna tidak ditemukan' }, { status: 404 })
  }

  const row = res.rows[0]
  return NextResponse.json({
    ok: true,
    user: {
      id: row.id,
      name: row.name,
      email: row.email,
      username: row.username,
      role: row.role,
      bidang: row.bidang,
      accountStatus: row.account_status,
      allowedMenus: parseMenus(row.allowed_menus),
    },
  })
}

export async function DELETE(request: Request) {
  const session = await adminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await request.json()
  if (session.userId && id === session.userId) {
    return NextResponse.json({ error: 'Akun administrator aktif tidak dapat dihapus.' }, { status: 400 })
  }
  await db.delete(user).where(eq(user.id, String(id)))
  return NextResponse.json({ ok: true })
}
