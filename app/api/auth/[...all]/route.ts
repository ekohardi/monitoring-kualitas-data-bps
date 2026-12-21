import { auth } from '@/lib/auth'
import { pool } from '@/lib/db'
import { toNextJsHandler } from 'better-auth/next-js'

const handler = toNextJsHandler(auth)
let authColumnsEnsured = false

async function ensureAuthColumns() {
  if (authColumnsEnsured || !process.env.DATABASE_URL) return
  try {
    await pool.query(`ALTER TABLE "user" ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'Aktif'`)
    await pool.query(`ALTER TABLE "user" ADD COLUMN IF NOT EXISTS allowed_menus TEXT`)
    authColumnsEnsured = true
  } catch (err) {
    console.error('Failed to ensure auth user columns:', err)
  }
}

export async function GET(request: Request) {
  await ensureAuthColumns()
  return handler.GET(request)
}

export async function POST(request: Request) {
  await ensureAuthColumns()
  return handler.POST(request)
}
