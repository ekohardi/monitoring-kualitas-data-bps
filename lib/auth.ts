import { betterAuth } from 'better-auth'
import { pool } from '@/lib/db'

const isV0 = Boolean(process.env.V0_RUNTIME_URL || process.env.V0_DEV_APP_URL || process.env.V0_BUILD_URL || process.env.V0_SANDBOX_URL)

const origins = [
  'http://localhost:*',
  'https://kualitasse.bpstuban.my.id',
  'http://127.0.0.1:*',
  'http://10.*:*',
  'http://192.168.*:*',
  'http://172.*:*',
  'http://localhost:3523',
  'http://127.0.0.1:3523',
  'http://10.10.10.128:3523',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3001',
  'http://10.10.10.128:3000',
  'http://10.10.10.128:3001',
  ...(process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : []),
  ...(process.env.NODE_ENV === 'development' ? [process.env.V0_RUNTIME_URL, process.env.V0_DEV_APP_URL, process.env.V0_BUILD_URL, process.env.V0_SANDBOX_URL].filter(Boolean) : []),
  ...(process.env.NODE_ENV === 'production' ? [process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`, process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`].filter(Boolean) : []),
] as string[]

export const auth = betterAuth({
  database: pool,
  baseURL: process.env.BETTER_AUTH_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : process.env.V0_RUNTIME_URL ?? 'http://localhost:3523'),
  emailAndPassword: { enabled: true, autoSignIn: true },
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        socialProviders: {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          },
        },
      }
    : {}),
  trustedOrigins: origins,
  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
  user: {
    additionalFields: {
      username: { type: 'string', required: false },
      role: { type: 'string', required: false, defaultValue: 'Petugas Lapangan' },
      bidang: { type: 'string', required: false, defaultValue: 'Distribusi' },
      accountStatus: { type: 'string', required: false, defaultValue: 'Aktif', fieldName: 'account_status' },
      allowedMenus: { type: 'string', required: false, fieldName: 'allowed_menus' },
    },
  },
  databaseHooks: {
    account: {
      create: {
        after: async (acc) => {
          if (acc.providerId === 'google' && acc.userId) {
            try {
              await pool.query(`ALTER TABLE "user" ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'Aktif'`)
              const res = await pool.query(
                `SELECT id, email, username, role, "createdAt" FROM "user" WHERE id = $1 LIMIT 1`,
                [acc.userId]
              )
              const u = res.rows[0]
              if (u) {
                const ageMs = Date.now() - new Date(u.createdAt).getTime()
                const isNewUser = !isNaN(ageMs) && ageMs < 120000
                const isAdmin = String(u.role || '').toLowerCase().includes('admin')
                const fallbackUsername = u.email ? String(u.email).split('@')[0].toLowerCase() : null
                if (!u.username && fallbackUsername) {
                  await pool.query(
                    `UPDATE "user" SET username = $1 WHERE id = $2 AND (username IS NULL OR username = '')`,
                    [fallbackUsername, u.id]
                  ).catch(() => null)
                }
                if (isNewUser && !isAdmin) {
                  await pool.query(`UPDATE "user" SET account_status = 'Pending' WHERE id = $1`, [u.id])
                }
              }
            } catch (err) {
              console.error('Google account hook error:', err)
            }
          }
        },
      },
    },
  },
  ...(isV0 ? { advanced: { defaultCookieAttributes: { sameSite: 'none' as const, secure: true } } } : {}),
})
