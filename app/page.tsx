'use client'

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'
import { downloadProgressRekapPdf } from '@/lib/pdf-rekap'
import { AlertCircle, BarChart3, CheckCircle2, ChevronDown, Database, Download, ExternalLink, Eye, FileCheck2, FileSpreadsheet, History, LayoutDashboard, LogOut, Menu, MoreHorizontal, Pencil, Plus, RotateCw, Search, Settings, ShieldCheck, Trash2, Upload, UserRoundCheck, Users, UserRoundX, X } from 'lucide-react'

type Tab = 'dashboard' | 'stage3' | 'negative' | 'kbli' | 'kbli_check' | 'konfirmasi_kbli' | 'check_tenaga_kerja' | 'seleksi_mitra' | 'progress_konfirmasi_kbli' | 'progress_tenaga_kerja' | 'aktivasi_akun' | 'progress_check' | 'users' | 'version_log'

const ALL_MENU_OPTIONS: Array<{ id: Tab; label: string }> = [
  { id: 'dashboard', label: 'Ringkasan' },
  { id: 'kbli_check', label: 'KBLI Check' },
  { id: 'konfirmasi_kbli', label: 'Konfirmasi KBLI' },
  { id: 'check_tenaga_kerja', label: 'Check Tenaga Kerja, Pendapatan, Keg Utama' },
  { id: 'seleksi_mitra', label: 'Seleksi Mitra' },
  { id: 'progress_check', label: 'Progress Check' },
  { id: 'progress_tenaga_kerja', label: 'Progress Check Tenaga Kerja, Pendapatan and Keg Utama' },
  { id: 'progress_konfirmasi_kbli', label: 'Progress Konfirmasi KBLI' },
  { id: 'aktivasi_akun', label: 'Konfirmasi Aktivasi' },
  { id: 'users', label: 'Manajemen Pengguna' },
  { id: 'version_log', label: 'Version Log' },
]

function parseAllowedMenus(raw: any): Tab[] | null {
  if (!raw) return null
  if (Array.isArray(raw)) return raw as Tab[]
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? (parsed as Tab[]) : null
    } catch {
      return null
    }
  }
  return null
}

const negativeColumns = ['level_2_full_code', 'level_6_full_code', 'assignment_id', 'nama_principal', 'kategori', 'kbli_akhir', 'tahun_operasi', 'catatan', 'r27a_omzet', 'r26c_biaya_pembelian', 'r26b_biaya_produksi', 'r26d_biaya_operasional', 'nilai_tambah', 'link_fasih', 'source_file', 'source_folder']
const kbliColumns = ['level_3_full_code', 'level_3_name', 'level_4_full_code', 'level_4_name', 'level_6_full_code', 'level_6_name', 'assignment_status_alias', 'nama_di_prelist', 'nama_usaha', 'kategori', 'kategori_2025', 'kbli_akhir', 'keg_utama', 'index1', 'link_fasih']

const sampleNegative = [
  ['52', '5260101001', 'TBN-00124', 'Warung Sumber Rejeki', 'Perdagangan', '47111', '2024', 'Omzet belum terisi', '0', '0', '0', '0', '0', 'Lihat', 'ntb_2025.csv', 'Tuban/01'],
  ['52', '5260101002', 'TBN-00125', 'Bengkel Maju Jaya', 'Jasa', '45201', '2023', 'Perlu konfirmasi biaya', '12000000', '4500000', '1800000', '2100000', '3600000', 'Lihat', 'ntb_2025.csv', 'Tuban/01'],
  ['52', '5260101003', 'TBN-00126', 'Toko Berkah', 'Perdagangan', '47112', '2024', 'Data lengkap', '8600000', '2100000', '900000', '1100000', '4400000', 'Lihat', 'ntb_2025.csv', 'Tuban/02'],
]

function Login({ onLogin }: { onLogin: (user: any) => void }) {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e?: React.FormEvent) {
    if (e) e.preventDefault()
    if (!identifier.trim() || !password) {
      setError('Email/username dan password wajib diisi.')
      return
    }
    setError('')
    setLoading(true)

    try {
      const lookup = await fetch(`/api/users/lookup?identifier=${encodeURIComponent(identifier.trim())}`)
      const account = await lookup.json().catch(() => ({}))
      if (!lookup.ok || !account.email) {
        setError('Username/email atau password tidak valid.')
        setLoading(false)
        return
      }

      const result = await authClient.signIn.email({ email: account.email, password })
      if (result.error) {
        console.warn('Login error detail:', result.error)
        setError(result.error.message || 'Username/email atau password tidak valid.')
        setLoading(false)
      } else {
        const loggedUser = {
          ...account,
          ...(result.data?.user || {}),
          username: (result.data?.user as any)?.username || account.username || identifier.trim().replace(/@.*$/, ''),
          name: result.data?.user?.name || account.name || account.username || identifier.trim(),
          role: (result.data?.user as any)?.role || account.role || 'Petugas Lapangan',
        }
        onLogin(loggedUser)
      }
    } catch (err) {
      console.error('Login error:', err)
      setError('Terjadi kesalahan saat masuk. Coba lagi.')
      setLoading(false)
    }
  }

  async function loginWithGoogle() {
    setError('')
    setLoading(true)
    try {
      const res = await authClient.signIn.social({
        provider: 'google',
        callbackURL: '/',
      })
      if (res?.error) {
        setError(res.error.message || 'Gagal masuk dengan Google SSO.')
        setLoading(false)
      }
    } catch (err) {
      console.error('Google SSO error:', err)
      setError('Gagal menghubungkan ke Google SSO. Pastikan konfigurasi OAuth tersedia.')
      setLoading(false)
    }
  }

  return (
    <main className="login-shell">
      <div className="login-art">
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <img src="/icon.svg" alt="Logo BPS" style={{ width: 46, height: 46 }} />
          <div className="brand-mark">BPS</div>
        </div>
        <div>
          <p className="eyebrow">SISTEM MONITORING</p>
          <h1>Kualitas Data<br /><span>BPS Kabupaten Tuban</span></h1>
          <p className="login-copy">Pantau, validasi, dan tingkatkan kualitas data statistik sektoral secara terintegrasi.</p>
        </div>
        <div className="login-foot">Badan Pusat Statistik Kabupaten Tuban<br />Data berkualitas untuk Tuban yang lebih baik.</div>
      </div>
      <div className="login-card">
        <div className="mobile-brand">BPS TUBAN</div>
        <p className="eyebrow blue">SELAMAT DATANG</p>
        <h2>Masuk ke Dashboard</h2>
        <p className="muted">Gunakan email atau username untuk melanjutkan.</p>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '13px' }}>
          <label>Email atau username</label>
          <input
            value={identifier}
            onChange={e => setIdentifier(e.target.value)}
            placeholder="admin atau nama@bps.go.id"
            autoComplete="username"
            disabled={loading}
          />
          <label>Password</label>
          <input
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="••••••••"
            type="password"
            autoComplete="current-password"
            disabled={loading}
          />
          {error && <p className="error-text">{error}</p>}
          <button type="submit" className="primary full" disabled={loading}>
            {loading ? 'Memproses...' : <>Masuk <span>→</span></>}
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '4px 0' }}>
            <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
            <span style={{ fontSize: 12, color: '#64748b' }}>atau</span>
            <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
          </div>
          <button
            type="button"
            className="outline full"
            disabled={loading}
            onClick={loginWithGoogle}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontWeight: 600 }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
              <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
            </svg>
            Masuk dengan Google (SSO)
          </button>
        </form>
      </div>
    </main>
  )
}

function App() {
  const { data: sessionData } = authClient.useSession()
  const [localUser, setLocalUser] = useState<any>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('bps_user')
        if (saved) return JSON.parse(saved)
      } catch { }
    }
    return null
  })
  const [manualLoggedIn, setManualLoggedIn] = useState(false)
  const [tab, setTab] = useState<Tab>('dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [progressMenuOpen, setProgressMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<'Semua' | 'Belum dicek' | 'Selesai'>('Semua')

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('bps_user')
        if (saved && !localUser) setLocalUser(JSON.parse(saved))
      } catch { }
    }
  }, [localUser])

  const currentUser = useMemo(() => {
    const raw = sessionData?.user || localUser
    if (!raw && !localUser) return null
    const rawUsername = (sessionData?.user as any)?.username || (localUser as any)?.username || ''
    const rawEmail = sessionData?.user?.email || localUser?.email || ''
    const rawName = sessionData?.user?.name || localUser?.name || ''
    const fallbackUsername = rawEmail ? rawEmail.split('@')[0] : (rawName || 'admin')
    const username = rawUsername || fallbackUsername
    const name = rawName || username
    const role = (sessionData?.user as any)?.role || (localUser as any)?.role || 'Administrator'
    const accountStatus = (sessionData?.user as any)?.accountStatus || (localUser as any)?.accountStatus || 'Aktif'
    const allowedMenus = (sessionData?.user as any)?.allowedMenus ?? (localUser as any)?.allowedMenus ?? null
    const initials = (name || username || 'U')
      .split(' ')
      .filter(Boolean)
      .map((p: string) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'U'

    return {
      ...localUser,
      ...sessionData?.user,
      username,
      name,
      role,
      accountStatus,
      allowedMenus,
      initials,
    }
  }, [sessionData?.user, localUser])

  const isLoggedIn = Boolean(currentUser || manualLoggedIn)

  const handleLogout = async () => {
    try {
      await authClient.signOut()
    } catch (err) {
      console.error('Sign out error:', err)
    }
    setLocalUser(null)
    setManualLoggedIn(false)
    setProfileOpen(false)
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('bps_user')
      } catch { }
    }
  }

  useEffect(() => {
    if (!profileOpen) return
    const handleClickOutside = () => setProfileOpen(false)
    window.addEventListener('click', handleClickOutside)
    return () => window.removeEventListener('click', handleClickOutside)
  }, [profileOpen])

  const rows = useMemo(() => tab === 'kbli' ? [] : sampleNegative, [tab])

  const isCurrentAdmin = String(currentUser?.role || '').toLowerCase().includes('admin')
  const customAllowedMenus = useMemo(() => parseAllowedMenus((currentUser as any)?.allowedMenus), [currentUser])
  const canAccessMenu = useCallback(
    (menuId: Tab) => {
      if (customAllowedMenus !== null) {
        if (isCurrentAdmin && menuId === 'users') return true
        return customAllowedMenus.includes(menuId)
      }
      if (!isCurrentAdmin && (menuId === 'progress_konfirmasi_kbli' || menuId === 'aktivasi_akun')) {
        return false
      }
      return true
    },
    [customAllowedMenus, isCurrentAdmin]
  )

  const nav: Array<{ id: Tab; label: string; icon: any }> = useMemo(
    () =>
      [
        { id: 'dashboard' as Tab, label: 'Ringkasan', icon: LayoutDashboard },
        { id: 'kbli_check' as Tab, label: 'KBLI Check', icon: FileCheck2 },
        { id: 'konfirmasi_kbli' as Tab, label: 'Konfirmasi KBLI', icon: ShieldCheck },
        { id: 'check_tenaga_kerja' as Tab, label: 'Check Tenaga Kerja, Pendapatan, Keg Utama', icon: Users },
        { id: 'seleksi_mitra' as Tab, label: 'Seleksi Mitra', icon: UserRoundCheck },
        { id: 'aktivasi_akun' as Tab, label: 'Konfirmasi Aktivasi', icon: UserRoundCheck },
        { id: 'users' as Tab, label: 'Manajemen Pengguna', icon: Users },
        { id: 'version_log' as Tab, label: 'Version Log', icon: History },
      ].filter(item => canAccessMenu(item.id)),
    [canAccessMenu]
  )

  const progressNav: Array<{ id: Tab; label: string }> = useMemo(
    () =>
      [
        { id: 'progress_check' as Tab, label: 'Progress Check' },
        { id: 'progress_konfirmasi_kbli' as Tab, label: 'Progress Konfirmasi KBLI' },
        { id: 'progress_tenaga_kerja' as Tab, label: 'Progress Check Tenaga Kerja, Pendapatan and Keg Utama' },
      ].filter(item => canAccessMenu(item.id)),
    [canAccessMenu]
  )

  useEffect(() => {
    if (!isLoggedIn) return
    if (!canAccessMenu(tab)) {
      const firstAllowed = nav[0]?.id || progressNav[0]?.id || 'dashboard'
      if (firstAllowed !== tab) setTab(firstAllowed)
    }
  }, [isLoggedIn, tab, canAccessMenu, nav, progressNav])

  useEffect(() => {
    const idf = currentUser?.email || currentUser?.username
    if (!isLoggedIn || !idf) return
    fetch(`/api/users/lookup?identifier=${encodeURIComponent(idf)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(acc => {
        if (!acc) return
        setLocalUser((prev: any) => {
          const next = { ...(prev || {}), allowedMenus: acc.allowedMenus ?? null, role: acc.role || prev?.role }
          try {
            localStorage.setItem('bps_user', JSON.stringify(next))
          } catch {}
          return next
        })
      })
      .catch(() => null)
  }, [isLoggedIn, currentUser?.email, currentUser?.username])

  if (!isLoggedIn) {
    return (
      <Login
        onLogin={(user) => {
          setLocalUser(user)
          setManualLoggedIn(true)
          if (typeof window !== 'undefined' && user) {
            try {
              localStorage.setItem('bps_user', JSON.stringify(user))
            } catch { }
          }
        }}
      />
    )
  }

  const userAccountStatus = String((currentUser as any)?.accountStatus || 'Aktif')
  if (userAccountStatus !== 'Aktif') {
    const isRejected = userAccountStatus === 'Ditolak' || userAccountStatus === 'Nonaktif'
    return (
      <main className="login-shell" style={{ gridTemplateColumns: '1fr', placeItems: 'center', padding: 24 }}>
        <div className="panel" style={{ maxWidth: 480, width: '100%', padding: 28, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img src="/icon.svg" alt="Logo BPS" style={{ width: 40, height: 40 }} />
            <div>
              <p className="eyebrow blue" style={{ margin: 0 }}>VERIFIKASI AKUN SSO</p>
              <h2 style={{ margin: '2px 0 0', fontSize: 22 }}>
                {isRejected ? 'Akses Akun Belum Diaktifkan' : 'Menunggu Aktivasi Admin'}
              </h2>
            </div>
          </div>

          <div style={{ padding: '12px 14px', borderRadius: 10, background: isRejected ? '#fef2f2' : '#fffbeb', border: isRejected ? '1px solid #fecaca' : '1px solid #fde68a', fontSize: 13, color: isRejected ? '#991b1b' : '#92400e', lineHeight: 1.55 }}>
            {isRejected
              ? `Status akun Anda saat ini adalah "${userAccountStatus}". Hubungi Administrator BPS Kabupaten Tuban untuk mengaktifkan kembali akun Anda.`
              : 'Login dengan Google SSO berhasil! Namun akun Anda masih berstatus Pending dan memerlukan aktivasi oleh Administrator sebelum dapat mengakses menu monitoring.'}
          </div>

          <div style={{ padding: '12px 14px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div><strong>Nama:</strong> {currentUser?.name || '-'}</div>
            <div><strong>Email:</strong> {currentUser?.email || '-'}</div>
            <div><strong>Username:</strong> @{currentUser?.username || '-'}</div>
            <div>
              <strong>Status:</strong>{' '}
              <span className={isRejected ? 'badge inactive' : 'badge pending'}>{userAccountStatus}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              className="primary"
              style={{ flex: 1 }}
              onClick={() => {
                if (typeof window !== 'undefined') window.location.reload()
              }}
            >
              <RotateCw style={{ width: 15, height: 15 }} /> Periksa Status Aktivasi
            </button>
            <button className="outline" onClick={handleLogout}>
              <LogOut style={{ width: 15, height: 15 }} /> Keluar
            </button>
          </div>
        </div>
      </main>
    )
  }

  const isProgressTab = progressNav.some(p => p.id === tab)
  const activeLabel = nav.find(n => n.id === tab)?.label || progressNav.find(p => p.id === tab)?.label || 'Monitoring'
  const tableCols = (tab === 'kbli' || tab === 'kbli_check') ? kbliColumns : negativeColumns

  return (
    <div className="app-shell">
      {mobileOpen && <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} aria-label="Tutup menu navigasi" />}
      <aside className={mobileOpen ? 'sidebar open' : 'sidebar'}>
        <div className="side-brand">
          <img src="/icon.svg" alt="Logo BPS" style={{ width: 34, height: 34, flexShrink: 0 }} />
          <div><strong>Kualitas Data</strong><span>Kabupaten Tuban</span></div>
          <button className="close-nav" onClick={() => setMobileOpen(false)} aria-label="Tutup navigasi"><X /></button>
        </div>
        <div className="side-section">MENU UTAMA</div>
        <nav>
          {nav.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={tab === item.id ? 'nav-item active' : 'nav-item'}
                onClick={() => { setTab(item.id); setMobileOpen(false) }}
              >
                <Icon />{item.label}
              </button>
            )
          })}

          {progressNav.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <button
                type="button"
                className={isProgressTab ? 'nav-item active' : 'nav-item'}
                onClick={() => setProgressMenuOpen(prev => !prev)}
                style={{ justifyContent: 'space-between' }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <BarChart3 /> Progress
                </span>
                <ChevronDown
                  style={{
                    width: 16,
                    height: 16,
                    transition: 'transform 0.2s ease',
                    transform: progressMenuOpen || isProgressTab ? 'rotate(180deg)' : 'rotate(0deg)',
                  }}
                />
              </button>
              {(progressMenuOpen || isProgressTab) && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 18 }}>
                  {progressNav.map(sub => (
                    <button
                      key={sub.id}
                      type="button"
                      className={tab === sub.id ? 'nav-item active' : 'nav-item'}
                      onClick={() => { setTab(sub.id); setMobileOpen(false) }}
                      style={{ fontSize: 12.5, padding: '8px 12px' }}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-item"><Settings /> Pengaturan</button>
          <button className="nav-item logout" onClick={handleLogout}><LogOut /> Keluar</button>
        </div>
      </aside>
      <div className="main-area">
        <header>
          <button className="menu-btn" onClick={() => setMobileOpen(true)} title="Buka menu navigasi" aria-label="Buka menu navigasi"><Menu /></button>
          <div className="crumb">Monitoring <span>/</span> {isProgressTab ? <><span>Progress</span> <span>/</span> </> : null}<strong>{activeLabel}</strong></div>
          <div className="header-actions">
            <button className="icon-button" aria-label="Pencarian"><Search /></button>
            <div className="profile-wrapper" style={{ position: 'relative' }} onClick={e => e.stopPropagation()}>
              <div
                className="profile"
                onClick={() => setProfileOpen(prev => !prev)}
                style={{ cursor: 'pointer', userSelect: 'none' }}
                title={`Login sebagai @${currentUser?.username || 'user'}`}
              >
                <div className="avatar">{currentUser?.initials || 'U'}</div>
                <div>
                  <strong>{currentUser?.username || currentUser?.name || 'admin'}</strong>
                  <span>{currentUser?.role || 'Administrator'}</span>
                </div>
                <ChevronDown style={{ transform: profileOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
              </div>

              {profileOpen && (
                <div
                  className="profile-dropdown"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: '46px',
                    width: '230px',
                    zIndex: 100,
                    background: 'white',
                    border: '1px solid #dbe6f0',
                    borderRadius: '10px',
                    boxShadow: '0 16px 36px #173b5b20',
                    padding: '12px',
                  }}
                >
                  <div style={{ paddingBottom: '10px', borderBottom: '1px solid #edf2f6', marginBottom: '8px' }}>
                    <strong style={{ display: 'block', fontSize: '13px', color: 'var(--ink)' }}>
                      {currentUser?.name || currentUser?.username}
                    </strong>
                    <span style={{ display: 'block', fontSize: '11px', color: '#8a9caf', marginTop: '2px' }}>
                      @{currentUser?.username || 'user'}
                    </span>
                    {currentUser?.email && (
                      <span style={{ display: 'block', fontSize: '11px', color: '#8a9caf', marginTop: '1px' }}>
                        {currentUser.email}
                      </span>
                    )}
                    <span
                      style={{
                        display: 'inline-block',
                        fontSize: '10px',
                        background: '#e6f1fb',
                        color: 'var(--blue)',
                        padding: '3px 8px',
                        borderRadius: '12px',
                        marginTop: '6px',
                        fontWeight: 600,
                      }}
                    >
                      {currentUser?.role || 'Administrator'}
                    </span>
                  </div>
                  <button
                    onClick={handleLogout}
                    style={{
                      width: '100%',
                      border: 0,
                      background: 'transparent',
                      color: '#b24d4d',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 10px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: 600,
                      textAlign: 'left',
                    }}
                  >
                    <LogOut style={{ width: 15, height: 15 }} /> Keluar
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="content">
          {tab === 'dashboard' ? (
            <Dashboard setTab={setTab} />
          ) : tab === 'konfirmasi_kbli' ? (
            <KonfirmasiKbliPage currentUser={currentUser} />
          ) : tab === 'check_tenaga_kerja' ? (
            <CheckTenagaKerjaPage currentUser={currentUser} />
          ) : tab === 'seleksi_mitra' ? (
            <SeleksiMitraPage currentUser={currentUser} />
          ) : tab === 'progress_konfirmasi_kbli' && isCurrentAdmin ? (
            <ProgressKonfirmasiKbliPage currentUser={currentUser} />
          ) : tab === 'progress_tenaga_kerja' ? (
            <ProgressTenagaKerjaPage />
          ) : tab === 'aktivasi_akun' && isCurrentAdmin ? (
            <AktivasiAkunPage currentUser={currentUser} />
          ) : tab === 'version_log' ? (
            <VersionLogPage />
          ) : tab === 'progress_check' ? (
            <ProgressCheckPage
              currentUser={currentUser}
              onNavigateToKbliCheck={(officerFilter) => {
                setTab('kbli_check')
                setQuery(officerFilter)
              }}
            />
          ) : tab === 'users' ? (
            <UsersPage currentUser={currentUser} />
          ) : (
            <TablePage
              tab={tab}
              columns={tableCols}
              rows={rows}
              query={query}
              setQuery={setQuery}
              status={status}
              setStatus={setStatus}
              currentUser={currentUser}
            />
          )}
        </main>
      </div>
    </div>
  )
}

function Dashboard({ setTab }: { setTab: (t: Tab) => void }) {
  const [data, setData] = useState<{
    totalAssignment: number
    sudahDicek: number
    belumDicek: number
    perluTindakLanjut: number
    percentComplete: number
    stageOfficers: Array<{ name: string; count: string; percent: string; percentNum?: number }>
    activities: Array<{ initials: string; name: string; action: string; time: string }>
  }>({
    totalAssignment: 0,
    sudahDicek: 0,
    belumDicek: 0,
    perluTindakLanjut: 0,
    percentComplete: 0,
    stageOfficers: [],
    activities: [],
  })
  const [loading, setLoading] = useState(true)

  const loadData = async () => {
    try {
      setLoading(true)
      const res = await fetch(`/api/dashboard?_t=${Date.now()}`, { cache: 'no-store' })
      if (res.ok) {
        const json = await res.json()
        setData(json)
      }
    } catch (e) {
      console.error('Failed to load dashboard data:', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow blue">OVERVIEW</p>
          <h1>Ringkasan Kualitas Data</h1>
          <p className="muted">Pantau progres validasi data BPS Kabupaten Tuban secara realtime.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            className="outline"
            onClick={loadData}
            title="Muat ulang data dari database"
            disabled={loading}
            style={{ cursor: loading ? 'wait' : 'pointer' }}
          >
            <RotateCw className={loading ? 'animate-spin' : ''} style={{ width: 14, height: 14 }} />
            <span>{loading ? 'Memuat...' : 'Refresh'}</span>
          </button>
          <button className="primary" onClick={() => setTab('kbli_check')}>
            <FileCheck2 style={{ width: 15, height: 15 }} /> KBLI Check
          </button>
        </div>
      </div>

      <div className="stats">
        <Stat
          title="Total Assignment"
          value={data.totalAssignment.toLocaleString('id-ID')}
          change={`${data.totalAssignment > 0 ? '+' : ''}${data.totalAssignment}`}
          icon={Database}
          tone="blue"
          subtext="total assignment"
        />
        <Stat
          title="Sudah Dicek"
          value={data.sudahDicek.toLocaleString('id-ID')}
          change={`${data.percentComplete}%`}
          icon={CheckCircle2}
          tone="green"
          subtext="terselesaikan"
        />
        <Stat
          title="Perlu Tindak Lanjut"
          value={data.perluTindakLanjut.toLocaleString('id-ID')}
          change={`${data.perluTindakLanjut}`}
          icon={FileCheck2}
          tone="orange"
          subtext="perlu konfirmasi/NTB"
        />
      </div>

      <section className="panel progress-panel">
        <div className="panel-head">
          <div>
            <h3>Progress Validasi</h3>
            <p className="muted">Status pemeriksaan seluruh data</p>
          </div>
          <span className="period">2025 <ChevronDown /></span>
        </div>
        <div className="big-progress">
          <div
            className="progress-ring"
            style={{
              background: `conic-gradient(var(--blue) ${data.percentComplete}%, #e8eff5 0)`
            }}
          >
            <strong>{data.percentComplete}%</strong>
            <span>selesai</span>
          </div>
          <div className="legend">
            <div>
              <i className="dot blue-dot" />
              Sudah dicek <b>{data.sudahDicek.toLocaleString('id-ID')}</b>
            </div>
            <div>
              <i className="dot orange-dot" />
              Belum dicek <b>{data.belumDicek.toLocaleString('id-ID')}</b>
            </div>
            <div>
              <i className="dot gray-dot" />
              Perlu tindak lanjut <b>{data.perluTindakLanjut.toLocaleString('id-ID')}</b>
            </div>
          </div>
        </div>
      </section>

      <section className="panel activity">
        <div className="panel-head">
          <div>
            <h3>Aktivitas Terbaru</h3>
            <p className="muted">Pembaruan data dari tabel sistem</p>
          </div>
          <button className="text-button" onClick={loadData}>Perbarui log ↻</button>
        </div>
        <div className="activity-list">
          {data.activities && data.activities.length > 0 ? (
            data.activities.map((x, idx) => (
              <div className="activity-item" key={idx}>
                <div className="avatar soft">{x.initials}</div>
                <div>
                  <strong>{x.name}</strong> <span>{x.action}</span>
                  <small>{x.time}</small>
                </div>
              </div>
            ))
          ) : (
            <p className="muted" style={{ padding: '12px 0', fontSize: '12px' }}>
              {loading ? 'Memuat aktivitas dari database...' : 'Belum ada aktivitas tercatat pada tabel database.'}
            </p>
          )}
        </div>
      </section>
    </>
  )
}

function Stat({
  title,
  value,
  change,
  icon: Icon,
  tone,
  subtext = 'dari database',
}: {
  title: string
  value: string
  change: string
  icon: any
  tone: string
  subtext?: string
}) {
  return (
    <div className={'stat stat-' + tone}>
      <div className="stat-icon"><Icon /></div>
      <div>
        <p>{title}</p>
        <h2>{value}</h2>
        <span>{change} <em>{subtext}</em></span>
      </div>
    </div>
  )
}
type CheckState = { kbli: boolean; ntb: boolean; kewajaran: boolean; checkedBy?: string; checkedAt?: string }
const combinedChecks: Record<string, CheckState> = {
  'TBN-00124': { kbli: true, ntb: false, kewajaran: false, checkedBy: 'Admin Rina', checkedAt: '30 Sep 2026, 09:42' },
  'TBN-00125': { kbli: true, ntb: true, kewajaran: false, checkedBy: 'Dwi Santoso', checkedAt: '30 Sep 2026, 10:15' },
  'TBN-00126': { kbli: false, ntb: false, kewajaran: false },
}
type CrossCheckRecord = {
  id: string
  assignmentId: string
  namaUsaha: string
  namaDiPrelist?: string
  kategori?: string
  kategori2025?: string
  kbliAkhir: string
  kegUtama?: string
  linkFasih: string
  hasKbli?: boolean
  hasNtb?: boolean
  status?: string
  check?: CheckState
  level3FullCode?: string
  level3Name?: string
  keterangan?: string
  perbaikanKbli?: string
  kbli: {
    id?: number | string
    assignmentId?: string
    namaUsaha?: string
    namaDiPrelist?: string
    kbliAkhir?: string
    kategori?: string
    kategori2025?: string
    kegUtama?: string
    status?: string
    assignmentStatusAlias?: string
    level3FullCode?: string
    level3Name?: string
    level4FullCode?: string
    level4Name?: string
    level6FullCode?: string
    level6Name?: string
    index1?: string
    linkFasih?: string
    keterangan?: string
    perbaikanKbli?: string
    extraFields?: Record<string, any>
  } | null
  ntb: {
    id?: number | string
    assignmentId?: string
    namaPrincipal?: string
    kategori?: string
    kbliAkhir?: string
    tahunOperasi?: number | string
    catatan?: string
    keterangan?: string
    perbaikanKbli?: string
    r27aOmzet?: string
    r26cBiayaPembelian?: string
    r26bBiayaProduksi?: string
    r26dBiayaOperasional?: string
    nilaiTambah?: string
    level2FullCode?: string
    level6FullCode?: string
    sourceFile?: string
    sourceFolder?: string
    linkFasih?: string
    extraFields?: Record<string, any>
  } | null
}

function downloadCsvTemplate(type: 'kbli' | 'kbli_check' = 'kbli_check') {
  const headers = [
    'assignment_id',
    'nama_di_prelist',
    'nama_usaha',
    'kategori',
    'kategori_2025',
    'kbli_akhir',
    'kegiatan_utama',
    'level_3_kode_nama',
    'level_4_kode_nama',
    'level_6_kode_nama',
    'keterangan',
    'perbaikan_kbli',
    'link_fasih'
  ]

  const templateRows = [
    [
      'TBN-00130',
      'Toko Berkah Mandiri',
      'Toko Berkah Mandiri',
      'Perdagangan',
      'Perdagangan Eceran',
      '47111',
      'Penjualan kebutuhan pokok sembako, beras, minyak goreng, dan gula',
      'G.47 - Perdagangan Eceran',
      '471 - Perdagangan Eceran di Toko',
      '47111 - Perdagangan Eceran Berbagai Barang yang Utamanya Makanan di Toko',
      'Data omzet dan identitas sudah sesuai pembukuan',
      '47111',
      'https://fasih.bps.go.id/survey/TBN-00130'
    ],
    [
      'TBN-00131',
      'Bengkel Motor Cak No',
      'Bengkel Motor Cak No',
      'Jasa',
      'Jasa Reparasi',
      '45201',
      'Jasa service dan reparasi sepeda motor roda dua, servis berkala, ganti oli mesin',
      'S.95 - Reparasi Komputer & Keperluan Pribadi',
      '452 - Reparasi Kendaraan Bermotor',
      '45201 - Reparasi Mesin dan Kendaraan Bermotor Roda Dua',
      'Data lapangan sudah sesuai prelist',
      '45201',
      'https://fasih.bps.go.id/survey/TBN-00131'
    ],
    [
      'TBN-00132',
      'RM Seafood Pantura Tuban',
      'RM Seafood Pantura Tuban',
      'Akomodasi & Makan Minum',
      'Penyediaan Makan Minum',
      '56101',
      'Penyedia makanan laut olahan rajungan, cumi-cumi, dan aneka seafood pesisir',
      'I.56 - Penyediaan Makanan dan Minuman',
      '561 - Restoran dan Rumah Makan',
      '56101 - Restoran dan Rumah Makan Tradisional Pesisir',
      'Biaya operasional sudah diverifikasi tim lapangan',
      '56101',
      'https://fasih.bps.go.id/survey/TBN-00132'
    ]
  ]

  exportToCsv(
    type === 'kbli_check' ? 'template_import_kbli_checks.csv' : 'template_import_check_data.csv',
    headers,
    templateRows
  )
}

function exportToCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const escapeCsv = (val: any) => {
    if (val === null || val === undefined) return '""'
    const str = String(val).replace(/"/g, '""')
    return `"${str}"`
  }
  const content = [
    headers.map(escapeCsv).join(','),
    ...rows.map(row => row.map(escapeCsv).join(','))
  ].join('\r\n')

  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function parseCsv(text: string): { headers: string[]; rows: Record<string, string>[]; delimiter: string } {
  // Strip UTF-8 BOM if present
  let cleanText = text.replace(/^\uFEFF/, '').trim()
  if (!cleanText) return { headers: [], rows: [], delimiter: ',' }

  // Auto-detect delimiter from first non-empty line
  const firstLine = cleanText.split(/\r?\n/).find(l => l.trim() !== '') || ''
  let delimiter = ','
  const commaCount = (firstLine.match(/,/g) || []).length
  const semiCount = (firstLine.match(/;/g) || []).length
  const tabCount = (firstLine.match(/\t/g) || []).length
  if (semiCount > commaCount && semiCount >= tabCount) {
    delimiter = ';'
  } else if (tabCount > commaCount && tabCount > semiCount) {
    delimiter = '\t'
  }

  // Parse fields respecting quotes and line breaks
  const rows: string[][] = []
  let currentRow: string[] = []
  let currentField = ''
  let inQuotes = false

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i]
    const nextChar = cleanText[i + 1]

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        currentField += char
      }
    } else {
      if (char === '"') {
        inQuotes = true
      } else if (char === delimiter) {
        currentRow.push(currentField.trim())
        currentField = ''
      } else if (char === '\r') {
        // ignore CR
      } else if (char === '\n') {
        currentRow.push(currentField.trim())
        if (currentRow.some(f => f !== '')) {
          rows.push(currentRow)
        }
        currentRow = []
        currentField = ''
      } else {
        currentField += char
      }
    }
  }

  if (currentField !== '' || currentRow.length > 0) {
    currentRow.push(currentField.trim())
    if (currentRow.some(f => f !== '')) {
      rows.push(currentRow)
    }
  }

  if (rows.length === 0) return { headers: [], rows: [], delimiter }

  const rawHeaders = rows[0].map(h => h.replace(/^["']|["']$/g, '').trim())
  const dataRows = rows.slice(1)

  const parsedObjects: Record<string, string>[] = []
  for (const r of dataRows) {
    const obj: Record<string, string> = {}
    rawHeaders.forEach((h, idx) => {
      if (h) {
        obj[h] = (r[idx] ?? '').replace(/^["']|["']$/g, '').trim()
      }
    })
    parsedObjects.push(obj)
  }

  return { headers: rawHeaders, rows: parsedObjects, delimiter }
}

function CrossTableDetail({
  item,
  onDownload,
  onEdit
}: {
  item: CrossCheckRecord
  onDownload?: () => void
  onEdit?: () => void
}) {
  const level3 = item.kbli?.level3FullCode && item.kbli?.level3Name
    ? `${item.kbli.level3FullCode} - ${item.kbli.level3Name}`
    : (item.kbli?.level3FullCode || item.kbli?.level3Name || '-')

  const level4 = item.kbli?.level4FullCode && item.kbli?.level4Name
    ? `${item.kbli.level4FullCode} - ${item.kbli.level4Name}`
    : (item.kbli?.level4FullCode || item.kbli?.level4Name || '-')

  const level6 = item.kbli?.level6FullCode && item.kbli?.level6Name
    ? `${item.kbli.level6FullCode} - ${item.kbli.level6Name}`
    : (item.kbli?.level6FullCode || item.kbli?.level6Name || item.ntb?.level6FullCode || '-')

  const keterangan = item.kbli?.keterangan && item.kbli.keterangan !== '-'
    ? item.kbli.keterangan
    : (item.keterangan && item.keterangan !== '-'
      ? item.keterangan
      : (item.ntb?.catatan && item.ntb.catatan !== '-'
        ? item.ntb.catatan
        : (item.ntb?.keterangan || '-')))

  const perbaikanKbli = item.kbli?.perbaikanKbli && item.kbli.perbaikanKbli !== '-'
    ? item.kbli.perbaikanKbli
    : (item.perbaikanKbli && item.perbaikanKbli !== '-'
      ? item.perbaikanKbli
      : (item.ntb?.perbaikanKbli || '-'))

  const detailsList = [
    { label: 'nama di prelist', value: item.kbli?.namaDiPrelist || item.namaDiPrelist || item.namaUsaha || '-', spanClass: '' },
    { label: 'nama usaha', value: item.kbli?.namaUsaha || item.namaUsaha || item.ntb?.namaPrincipal || '-', spanClass: '' },
    { label: 'kategori', value: item.kbli?.kategori || item.kategori || item.ntb?.kategori || '-', spanClass: '' },
    { label: 'kategori 2025', value: item.kbli?.kategori2025 || item.kategori2025 || '-', spanClass: '' },
    { label: 'kbli akhir', value: item.kbli?.kbliAkhir || item.kbliAkhir || item.ntb?.kbliAkhir || '-', spanClass: '' },
    { label: 'kegiatan utama', value: item.kbli?.kegUtama || item.kegUtama || item.ntb?.catatan || '-', spanClass: 'span-3' },
    { label: 'level 3 (kode & nama)', value: level3, spanClass: 'span-2' },
    { label: 'level 4 (kode & nama)', value: level4, spanClass: 'span-2' },
    { label: 'level 6 (kode & nama)', value: level6, spanClass: 'span-2' },
    { label: 'keterangan', value: keterangan, spanClass: 'span-2' },
    { label: 'perbaikan kbli', value: perbaikanKbli, spanClass: 'span-full accent' },
  ]

  const fasihUrl = item.linkFasih && item.linkFasih !== '-' ? item.linkFasih : null

  return (
    <div className="cross-table-container">
      <div className="cross-table-topbar">
        <div className="cross-table-title">
          <strong>Detail Assignment: {item.assignmentId}</strong>
        </div>
        <div className="cross-table-actions">
          {fasihUrl && (
            <a className="btn-fasih-external" href={fasihUrl} target="_blank" rel="noreferrer" title="Buka tautan Fasih">
              <ExternalLink /> Buka Fasih
            </a>
          )}
          {onEdit && (
            <button className="btn-edit-row" onClick={onEdit} title="Edit data baris ini di database">
              <Pencil /> Edit Baris
            </button>
          )}
          {onDownload && (
            <button className="btn-download-row" onClick={onDownload} title="Unduh data baris ini dalam format CSV">
              <Download /> Unduh Baris (CSV)
            </button>
          )}
        </div>
      </div>

      <div className="check-data-details-grid">
        {detailsList.map(field => (
          <div key={field.label} className={`check-detail-field ${field.spanClass || ''}`}>
            <small>{field.label}</small>
            <strong>{field.value}</strong>
          </div>
        ))}
      </div>
    </div>
  )
}

function TablePage({ tab, query, setQuery, status, setStatus, columns, rows, currentUser }: { tab: Tab, query: string, setQuery: (s: string) => void, status: string, setStatus: (s: any) => void, columns: string[], rows: string[][], currentUser?: any }) {
  const [checks, setChecks] = useState<Record<string, CheckState>>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('monitoring_checks')
      if (saved) {
        try { return JSON.parse(saved) } catch { }
      }
    }
    return combinedChecks
  })
  const isLiveTab = tab === 'kbli' || tab === 'kbli_check'
  const [expandedRow, setExpandedRow] = useState<string | null>(null)
  const [crossData, setCrossData] = useState<CrossCheckRecord[]>([])
  const [loading, setLoading] = useState(isLiveTab)
  const [editItem, setEditItem] = useState<CrossCheckRecord | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [formLoading, setFormLoading] = useState(false)
  const [selectedKategori, setSelectedKategori] = useState('Semua Kategori')
  const [selectedLevel3, setSelectedLevel3] = useState('Semua Level 3')
  const [selectedKeterangan, setSelectedKeterangan] = useState('Semua Keterangan')
  const [pageSize, setPageSize] = useState<number>(10)
  const [currentPage, setCurrentPage] = useState<number>(1)
  const [serverTotal, setServerTotal] = useState<number>(0)
  const [serverTotalAll, setServerTotalAll] = useState<number>(0)
  const [serverCategories, setServerCategories] = useState<string[]>([])
  const [serverLevel3Codes, setServerLevel3Codes] = useState<string[]>([])
  const [serverKeterangan, setServerKeterangan] = useState<string[]>([])
  const [debouncedQuery, setDebouncedQuery] = useState(query)

  interface ImportPreviewData {
    fileName: string
    delimiter: string
    totalRows: number
    validRows: any[]
    previewRows: any[]
    targetTable: string
  }

  interface ImportProgressState {
    active: boolean
    current: number
    total: number
    percent: number
    created: number
    updated: number
    statusText: string
    isFinished: boolean
    error?: string | null
  }

  const [importPreview, setImportPreview] = useState<ImportPreviewData | null>(null)
  const [importLoading, setImportLoading] = useState(false)
  const [importProgress, setImportProgress] = useState<ImportProgressState | null>(null)

  const isServerPaginated = tab === 'kbli_check'
  const title = tab === 'stage3'
    ? 'Pembagian Stage 3'
    : tab === 'negative'
      ? 'Checklist Data NTB Negatif'
      : tab === 'kbli_check'
        ? 'KBLI Check'
        : 'Check Data'

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query)
    }, 300)
    return () => clearTimeout(handler)
  }, [query])

  useEffect(() => {
    setSelectedKategori('Semua Kategori')
    setSelectedLevel3('Semua Level 3')
    setSelectedKeterangan('Semua Keterangan')
    setCurrentPage(1)
  }, [tab])

  useEffect(() => {
    setCurrentPage(1)
  }, [debouncedQuery, status, selectedKategori, selectedLevel3, selectedKeterangan, pageSize])

  const availableCategories = useMemo(() => {
    const set = new Set<string>(serverCategories)
    crossData.forEach(item => {
      const k1 = (item.kategori || item.kbli?.kategori || '').trim()
      const k2 = (item.ntb?.kategori || '').trim()
      if (k1 && k1 !== '-') set.add(k1)
      if (k2 && k2 !== '-') set.add(k2)
    })
    return Array.from(set).filter(Boolean).sort()
  }, [serverCategories, crossData])

  const availableLevel3Codes = useMemo(() => {
    const set = new Set<string>(serverLevel3Codes)
    crossData.forEach(item => {
      const l3 = (item.level3FullCode || item.kbli?.level3FullCode || '').trim()
      if (l3 && l3 !== '-' && l3 !== '') {
        set.add(l3)
      }
    })
    return Array.from(set).filter(Boolean).sort()
  }, [serverLevel3Codes, crossData])

  const availableKeterangan = useMemo(() => {
    const set = new Set<string>(serverKeterangan)
    crossData.forEach(item => {
      const ket = (item.keterangan || item.kbli?.keterangan || item.ntb?.catatan || item.ntb?.keterangan || '').trim()
      if (ket && ket !== '-' && ket !== '') {
        set.add(ket)
      }
    })
    return Array.from(set).filter(Boolean).sort()
  }, [serverKeterangan, crossData])

  const fetchControllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    if (selectedKategori !== 'Semua Kategori' && availableCategories.length > 0 && !availableCategories.includes(selectedKategori)) {
      setSelectedKategori('Semua Kategori')
    }
  }, [availableCategories, selectedKategori])

  useEffect(() => {
    if (selectedLevel3 !== 'Semua Level 3' && availableLevel3Codes.length > 0 && !availableLevel3Codes.includes(selectedLevel3)) {
      setSelectedLevel3('Semua Level 3')
    }
  }, [availableLevel3Codes, selectedLevel3])

  useEffect(() => {
    if (selectedKeterangan !== 'Semua Keterangan' && availableKeterangan.length > 0 && !availableKeterangan.includes(selectedKeterangan)) {
      setSelectedKeterangan('Semua Keterangan')
    }
  }, [availableKeterangan, selectedKeterangan])

  const fetchData = useCallback((showLoading = false) => {
    if (showLoading) setLoading(true)

    if (fetchControllerRef.current) {
      try { fetchControllerRef.current.abort() } catch { }
    }
    const controller = new AbortController()
    fetchControllerRef.current = controller

    const isServerPaginated = tab === 'kbli_check'
    const endpoint = isServerPaginated ? '/api/kbli-checks' : (tab === 'kbli' ? '/api/check-data' : null)
    if (!endpoint) {
      if (showLoading) setLoading(false)
      return
    }

    const url = isServerPaginated
      ? `${endpoint}?page=${currentPage}&pageSize=${pageSize}&query=${encodeURIComponent(debouncedQuery)}&status=${encodeURIComponent(status)}&kategori=${encodeURIComponent(selectedKategori)}&level3=${encodeURIComponent(selectedLevel3)}&keterangan=${encodeURIComponent(selectedKeterangan)}&_t=${Date.now()}`
      : `${endpoint}?_t=${Date.now()}`

    fetch(url, {
      signal: controller.signal,
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache'
      }
    })
      .then(async response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json()
      })
      .then((res: any) => {
        if (controller.signal.aborted) return

        let items: CrossCheckRecord[] = []
        if (Array.isArray(res)) {
          items = res
          setServerTotal(res.length)
          setServerTotalAll(res.length)
        } else if (res && Array.isArray(res.data)) {
          items = res.data
          setServerTotal(typeof res.total === 'number' ? res.total : res.data.length)
          setServerTotalAll(typeof res.totalAll === 'number' ? res.totalAll : (res.total ?? res.data.length))
          if (Array.isArray(res.categories) && res.categories.length > 0) {
            setServerCategories(res.categories)
          }
          if (Array.isArray(res.level3Codes) && res.level3Codes.length > 0) {
            setServerLevel3Codes(res.level3Codes)
          }
          if (Array.isArray(res.keteranganList) && res.keteranganList.length > 0) {
            setServerKeterangan(res.keteranganList)
          }
        }
        setCrossData(items)

        const checksFromDb: Record<string, CheckState> = {}
        items.forEach(it => {
          if (it.check) {
            checksFromDb[it.assignmentId] = it.check
          }
        })
        setChecks(prev => ({ ...prev, ...checksFromDb }))
      })
      .catch(err => {
        if (err?.name === 'AbortError') return
        console.error('Failed to load data:', err)
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })
  }, [tab, currentPage, pageSize, debouncedQuery, status, selectedKategori, selectedLevel3, selectedKeterangan])

  const fetchDataRef = useRef(fetchData)
  useEffect(() => {
    fetchDataRef.current = fetchData
  }, [fetchData])

  useEffect(() => {
    if (!isLiveTab) {
      setLoading(false)
      return
    }

    fetchData(true)

    // Real-time polling every 30 seconds for multi-user live status (also syncs on tab focus)
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        fetchDataRef.current(false)
      }
    }, 30000)

    const onFocus = () => {
      fetchDataRef.current(false)
    }
    window.addEventListener('focus', onFocus)

    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', onFocus)
      if (fetchControllerRef.current) {
        try { fetchControllerRef.current.abort() } catch { }
      }
    }
  }, [fetchData, isLiveTab])

  const updateCheck = async (id: string, key: keyof Pick<CheckState, 'kbli' | 'ntb' | 'kewajaran'>) => {
    const checkerName = currentUser?.username || currentUser?.name || 'Admin BPS'
    const curVal = Boolean(checks[id]?.[key])
    const newVal = !curVal
    const nowStr = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })

    // Optimistic UI update
    setChecks(current => ({
      ...current,
      [id]: {
        ...current[id],
        [key]: newVal,
        checkedBy: checkerName,
        checkedAt: nowStr
      }
    }))

    setCrossData(prev => prev.map(item => {
      if (item.assignmentId !== id) return item
      const itemKbli = key === 'kbli' ? newVal : Boolean(item.check?.kbli ?? checks[id]?.kbli)
      const itemNtb = key === 'ntb' ? newVal : Boolean(item.check?.ntb ?? checks[id]?.ntb)
      const itemWajar = key === 'kewajaran' ? newVal : Boolean(item.check?.kewajaran ?? checks[id]?.kewajaran)
      const newStatus = tab === 'kbli_check'
        ? (itemKbli ? 'Selesai Dicek' : 'Belum Dicek')
        : ((itemKbli && itemNtb && itemWajar) ? 'Selesai Dicek' : (itemKbli || itemNtb || itemWajar) ? 'Sedang Dicek' : 'Belum Dicek')
      return {
        ...item,
        status: newStatus,
        check: {
          kbli: itemKbli,
          ntb: itemNtb,
          kewajaran: itemWajar,
          checkedBy: checkerName,
          checkedAt: nowStr
        }
      }
    }))

    // Persist to database in real-time
    const endpoint = tab === 'kbli_check' ? '/api/kbli-checks' : '/api/check-data'
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'toggle_check',
          assignmentId: id,
          key,
          value: newVal,
          checkerName
        })
      })
      if (res.ok) {
        const json = await res.json()
        if (json.check) {
          setChecks(current => ({ ...current, [id]: json.check }))
          setCrossData(prev => prev.map(item => item.assignmentId === id ? { ...item, status: json.status, check: json.check } : item))
        }
      }
    } catch (err) {
      console.error('Failed to save check to database:', err)
    }
  }

  const isComplete = (id: string) => {
    const c = checks[id]
    if (!c) return false
    if (tab === 'kbli_check') {
      return Boolean(c.kbli)
    }
    return Boolean(c.kbli && c.ntb && c.kewajaran)
  }

  const filteredCrossData = useMemo(() => {
    if (isServerPaginated) return crossData

    return crossData.filter(item => {
      const l3 = item.level3FullCode || item.kbli?.level3FullCode || ''
      const itemKet = (item.keterangan || item.kbli?.keterangan || item.ntb?.catatan || item.ntb?.keterangan || '').trim()
      const matchQuery = `${item.assignmentId} ${item.namaUsaha} ${item.kbliAkhir} ${item.kbli?.kategori || ''} ${l3} ${itemKet}`.toLowerCase().includes(query.toLowerCase())
      if (!matchQuery) return false

      if (selectedKategori !== 'Semua Kategori') {
        const catKbli = (item.kategori || item.kbli?.kategori || '').trim().toLowerCase()
        const catNtb = (item.ntb?.kategori || '').trim().toLowerCase()
        const target = selectedKategori.trim().toLowerCase()
        if (catKbli !== target && catNtb !== target) {
          return false
        }
      }

      if (selectedLevel3 !== 'Semua Level 3') {
        const itemL3 = (item.level3FullCode || item.kbli?.level3FullCode || '').trim().toLowerCase()
        const targetL3 = selectedLevel3.trim().toLowerCase()
        if (itemL3 !== targetL3) {
          return false
        }
      }

      if (selectedKeterangan !== 'Semua Keterangan') {
        const targetKet = selectedKeterangan.trim().toLowerCase()
        if (itemKet.toLowerCase() !== targetKet) {
          return false
        }
      }

      if (status === 'Semua') return true
      const complete = isComplete(item.assignmentId)
      return status === 'Selesai' ? complete : !complete
    })
  }, [crossData, query, status, selectedKategori, selectedLevel3, selectedKeterangan, checks, isServerPaginated])

  const filteredRows = useMemo(() => {
    return rows.filter(row => {
      const id = row[2] || row[0]
      const text = row.join(' ').toLowerCase()
      if (!text.includes(query.toLowerCase())) return false
      if (status === 'Semua') return true
      const complete = isComplete(id)
      return status === 'Selesai' ? complete : !complete
    })
  }, [rows, query, status, checks])

  const downloadAllData = async () => {
    if (tab === 'kbli_check') {
      try {
        setLoading(true)
        const endpoint = `/api/kbli-checks?all=true&query=${encodeURIComponent(debouncedQuery)}&status=${encodeURIComponent(status)}&kategori=${encodeURIComponent(selectedKategori)}&level3=${encodeURIComponent(selectedLevel3)}&keterangan=${encodeURIComponent(selectedKeterangan)}&_t=${Date.now()}`
        const res = await fetch(endpoint)
        const json = await res.json()
        const exportItems: CrossCheckRecord[] = Array.isArray(json) ? json : (json.data || [])
        const headers = [
          'assignment_id',
          'nama_di_prelist',
          'nama_usaha',
          'kategori',
          'kategori_2025',
          'kbli_akhir',
          'kegiatan_utama',
          'level_3_kode_nama',
          'level_4_kode_nama',
          'level_6_kode_nama',
          'keterangan',
          'perbaikan_kbli',
          'link_fasih'
        ]
        const exportRows = exportItems.map(item => {
          const level3 = item.kbli?.level3FullCode && item.kbli?.level3Name
            ? `${item.kbli.level3FullCode} - ${item.kbli.level3Name}`
            : (item.kbli?.level3FullCode || item.kbli?.level3Name || '-')

          const level4 = item.kbli?.level4FullCode && item.kbli?.level4Name
            ? `${item.kbli.level4FullCode} - ${item.kbli.level4Name}`
            : (item.kbli?.level4FullCode || item.kbli?.level4Name || '-')

          const level6 = item.kbli?.level6FullCode && item.kbli?.level6Name
            ? `${item.kbli.level6FullCode} - ${item.kbli.level6Name}`
            : (item.kbli?.level6FullCode || item.kbli?.level6Name || item.ntb?.level6FullCode || '-')

          const keterangan = item.kbli?.keterangan && item.kbli.keterangan !== '-'
            ? item.kbli.keterangan
            : (item.keterangan && item.keterangan !== '-'
              ? item.keterangan
              : (item.ntb?.catatan && item.ntb.catatan !== '-'
                ? item.ntb.catatan
                : (item.ntb?.keterangan || '-')))

          const perbaikanKbli = item.kbli?.perbaikanKbli && item.kbli.perbaikanKbli !== '-'
            ? item.kbli.perbaikanKbli
            : (item.perbaikanKbli && item.perbaikanKbli !== '-'
              ? item.perbaikanKbli
              : (item.ntb?.perbaikanKbli || '-'))

          return [
            item.assignmentId,
            item.kbli?.namaDiPrelist || item.namaDiPrelist || item.namaUsaha || '-',
            item.kbli?.namaUsaha || item.namaUsaha || item.ntb?.namaPrincipal || '-',
            item.kbli?.kategori || item.kategori || item.ntb?.kategori || '-',
            item.kbli?.kategori2025 || item.kategori2025 || '-',
            item.kbli?.kbliAkhir || item.kbliAkhir || item.ntb?.kbliAkhir || '-',
            item.kbli?.kegUtama || item.kegUtama || item.ntb?.catatan || '-',
            level3,
            level4,
            level6,
            keterangan,
            perbaikanKbli,
            item.linkFasih
          ]
        })
        exportToCsv('kbli_checks_kualitas.csv', headers, exportRows)
      } catch (err) {
        console.error('Failed to export all kbli data:', err)
      } finally {
        setLoading(false)
      }
    } else if (isLiveTab) {
      const headers = [
        'assignment_id',
        'nama_di_prelist',
        'nama_usaha',
        'kategori',
        'kategori_2025',
        'kbli_akhir',
        'kegiatan_utama',
        'level_3_kode_nama',
        'level_4_kode_nama',
        'level_6_kode_nama',
        'keterangan',
        'perbaikan_kbli',
        'link_fasih'
      ]
      const exportRows = filteredCrossData.map(item => {
        const level3 = item.kbli?.level3FullCode && item.kbli?.level3Name
          ? `${item.kbli.level3FullCode} - ${item.kbli.level3Name}`
          : (item.kbli?.level3FullCode || item.kbli?.level3Name || '-')

        const level4 = item.kbli?.level4FullCode && item.kbli?.level4Name
          ? `${item.kbli.level4FullCode} - ${item.kbli.level4Name}`
          : (item.kbli?.level4FullCode || item.kbli?.level4Name || '-')

        const level6 = item.kbli?.level6FullCode && item.kbli?.level6Name
          ? `${item.kbli.level6FullCode} - ${item.kbli.level6Name}`
          : (item.kbli?.level6FullCode || item.kbli?.level6Name || item.ntb?.level6FullCode || '-')

        const keterangan = item.kbli?.keterangan && item.kbli.keterangan !== '-'
          ? item.kbli.keterangan
          : (item.keterangan && item.keterangan !== '-'
            ? item.keterangan
            : (item.ntb?.catatan && item.ntb.catatan !== '-'
              ? item.ntb.catatan
              : (item.ntb?.keterangan || '-')))

        const perbaikanKbli = item.kbli?.perbaikanKbli && item.kbli.perbaikanKbli !== '-'
          ? item.kbli.perbaikanKbli
          : (item.perbaikanKbli && item.perbaikanKbli !== '-'
            ? item.perbaikanKbli
            : (item.ntb?.perbaikanKbli || '-'))

        return [
          item.assignmentId,
          item.kbli?.namaDiPrelist || item.namaDiPrelist || item.namaUsaha || '-',
          item.kbli?.namaUsaha || item.namaUsaha || item.ntb?.namaPrincipal || '-',
          item.kbli?.kategori || item.kategori || item.ntb?.kategori || '-',
          item.kbli?.kategori2025 || item.kategori2025 || '-',
          item.kbli?.kbliAkhir || item.kbliAkhir || item.ntb?.kbliAkhir || '-',
          item.kbli?.kegUtama || item.kegUtama || item.ntb?.catatan || '-',
          level3,
          level4,
          level6,
          keterangan,
          perbaikanKbli,
          item.linkFasih
        ]
      })
      exportToCsv('check_data_kualitas.csv', headers, exportRows)
    } else {
      exportToCsv(`${tab}_data.csv`, columns, filteredRows)
    }
  }

  const downloadSingleRow = (item: CrossCheckRecord) => {
    const level3 = item.kbli?.level3FullCode && item.kbli?.level3Name
      ? `${item.kbli.level3FullCode} - ${item.kbli.level3Name}`
      : (item.kbli?.level3FullCode || item.kbli?.level3Name || '-')

    const level4 = item.kbli?.level4FullCode && item.kbli?.level4Name
      ? `${item.kbli.level4FullCode} - ${item.kbli.level4Name}`
      : (item.kbli?.level4FullCode || item.kbli?.level4Name || '-')

    const level6 = item.kbli?.level6FullCode && item.kbli?.level6Name
      ? `${item.kbli.level6FullCode} - ${item.kbli.level6Name}`
      : (item.kbli?.level6FullCode || item.kbli?.level6Name || item.ntb?.level6FullCode || '-')

    const keterangan = item.kbli?.keterangan && item.kbli.keterangan !== '-'
      ? item.kbli.keterangan
      : (item.keterangan && item.keterangan !== '-'
        ? item.keterangan
        : (item.ntb?.catatan && item.ntb.catatan !== '-'
          ? item.ntb.catatan
          : (item.ntb?.keterangan || '-')))

    const perbaikanKbli = item.kbli?.perbaikanKbli && item.kbli.perbaikanKbli !== '-'
      ? item.kbli.perbaikanKbli
      : (item.perbaikanKbli && item.perbaikanKbli !== '-'
        ? item.perbaikanKbli
        : (item.ntb?.perbaikanKbli || '-'))

    const headers = [
      'nama di prelist',
      'nama usaha',
      'kategori',
      'kategori 2025',
      'kbli akhir',
      'kegiatan utama',
      'level 3 (kode & nama)',
      'level 4 (kode & nama)',
      'level 6 (kode & nama)',
      'keterangan',
      'perbaikan kbli'
    ]
    const exportRows = [
      [
        item.kbli?.namaDiPrelist || item.namaDiPrelist || item.namaUsaha || '-',
        item.kbli?.namaUsaha || item.namaUsaha || item.ntb?.namaPrincipal || '-',
        item.kbli?.kategori || item.kategori || item.ntb?.kategori || '-',
        item.kbli?.kategori2025 || item.kategori2025 || '-',
        item.kbli?.kbliAkhir || item.kbliAkhir || item.ntb?.kbliAkhir || '-',
        item.kbli?.kegUtama || item.kegUtama || item.ntb?.catatan || '-',
        level3,
        level4,
        level6,
        keterangan,
        perbaikanKbli
      ]
    ]
    exportToCsv(`check_data_${item.assignmentId}.csv`, headers, exportRows)
  }

  const handleSaveEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editItem) return
    setFormLoading(true)
    const formData = new FormData(e.currentTarget)
    const endpoint = tab === 'kbli_check' ? '/api/kbli-checks' : '/api/check-data'
    const payload = {
      action: 'update',
      assignmentId: editItem.assignmentId,
      checkerName: currentUser?.username || currentUser?.name || 'Petugas BPS',
      checkerUserId: currentUser?.id || null,
      kbliData: {
        namaUsaha: formData.get('namaUsaha') as string,
        namaDiPrelist: formData.get('namaDiPrelist') as string,
        kbliAkhir: formData.get('kbliAkhir') as string,
        kategori: formData.get('kategori') as string,
        kategori2025: formData.get('kategori2025') as string,
        kegUtama: formData.get('kegUtama') as string,
        status: formData.get('status') as string,
        linkFasih: formData.get('linkFasih') as string,
        keterangan: formData.get('keterangan') as string,
        perbaikanKbli: formData.get('perbaikanKbli') as string,
      },
      ntbData: {
        namaPrincipal: formData.get('namaUsaha') as string,
        namaDiPrelist: formData.get('namaDiPrelist') as string,
        kbliAkhir: formData.get('kbliAkhir') as string,
        kategori: formData.get('kategori') as string,
        kategori2025: formData.get('kategori2025') as string,
        catatan: formData.get('keterangan') as string,
        keterangan: formData.get('keterangan') as string,
        perbaikanKbli: formData.get('perbaikanKbli') as string,
        linkFasih: formData.get('linkFasih') as string,
      }
    }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (!res.ok) throw new Error()
      setEditItem(null)
      fetchData(false)
    } catch {
      alert('Gagal menyimpan perubahan ke database.')
    } finally {
      setFormLoading(false)
    }
  }

  const handleAddAssignment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFormLoading(true)
    const formData = new FormData(e.currentTarget)
    const aid = (formData.get('assignmentId') as string || '').trim()
    if (!aid) {
      alert('Assignment ID wajib diisi.')
      setFormLoading(false)
      return
    }

    const endpoint = tab === 'kbli_check' ? '/api/kbli-checks' : '/api/check-data'
    const payload = {
      action: 'create',
      assignmentId: aid,
      checkerName: currentUser?.username || currentUser?.name || 'Admin BPS',
      checkerUserId: currentUser?.id || null,
      kbliData: {
        namaUsaha: formData.get('namaUsaha') as string,
        kbliAkhir: formData.get('kbliAkhir') as string,
        kategori: formData.get('kategori') as string,
        kategori2025: (formData.get('kategori2025') as string) || 'Perdagangan Eceran',
        kegUtama: formData.get('kegUtama') as string,
        status: 'Belum Dicek',
        linkFasih: formData.get('linkFasih') as string,
      },
      ntbData: {
        namaPrincipal: formData.get('namaUsaha') as string,
        kbliAkhir: formData.get('kbliAkhir') as string,
        kategori: formData.get('kategori') as string,
        catatan: formData.get('catatan') as string,
        nilaiTambah: formData.get('nilaiTambah') as string,
        r27aOmzet: formData.get('r27aOmzet') as string,
        linkFasih: formData.get('linkFasih') as string,
      }
    }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (!res.ok) throw new Error()
      setShowAddModal(false)
      fetchData(false)
    } catch {
      alert('Gagal menambahkan assignment ke database.')
    } finally {
      setFormLoading(false)
    }
  }

  const handleCsvImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const inputEl = e.target
    const reader = new FileReader()
    reader.onload = async (evt) => {
      const text = evt.target?.result as string
      if (!text || text.trim() === '') {
        alert('File CSV kosong atau tidak terbaca.')
        inputEl.value = ''
        return
      }

      const { rows, delimiter } = parseCsv(text)
      if (rows.length === 0) {
        alert('File CSV tidak memiliki baris data.')
        inputEl.value = ''
        return
      }

      // Filter & normalize rows that have a valid assignment_id or auto-generate fallback
      const validRows = rows.map((r, idx) => {
        const map = new Map<string, string>()
        for (const [k, v] of Object.entries(r)) {
          map.set(k.toLowerCase().replace(/[^a-z0-9]/g, ''), String(v))
        }
        let aid = map.get('assignmentid') || map.get('idassignment') || map.get('kodeassignment') || map.get('assignment') || map.get('id') || map.get('idunit') || map.get('kodesampel') || map.get('nobs') || map.get('nus') || map.get('kode') || map.get('no')
        const nama = map.get('namausaha') || map.get('nama') || map.get('namadiprelist') || map.get('perusahaan')
        if ((!aid || aid.trim() === '') && (nama && nama.trim() !== '')) {
          aid = `TBN-IMP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
        }
        return {
          ...r,
          assignment_id: aid || r.assignment_id || r.assignmentId || ''
        }
      }).filter(r => Boolean(r.assignment_id && r.assignment_id.trim() !== ''))

      if (validRows.length === 0) {
        alert('Tidak ditemukan baris data yang valid pada file CSV.\nSilakan gunakan tombol "Unduh Template CSV" untuk format kolom resmi.')
        inputEl.value = ''
        return
      }

      const delimiterName = delimiter === ';' ? 'Titik Koma (;)' : delimiter === '\t' ? 'Tab (\\t)' : 'Koma (,)'
      setImportProgress(null)
      setImportPreview({
        fileName: file.name,
        delimiter: delimiterName,
        totalRows: validRows.length,
        validRows,
        previewRows: validRows.slice(0, 5),
        targetTable: tab === 'kbli_check' ? 'kbli_checks' : 'kbli_checks & negative_ntb_checks'
      })
      inputEl.value = ''
    }
    reader.readAsText(file)
  }

  const executeImport = async () => {
    if (!importPreview || importPreview.validRows.length === 0) return
    setImportLoading(true)
    const allRows = importPreview.validRows
    const totalRows = allRows.length
    const endpoint = tab === 'kbli_check' ? '/api/kbli-checks' : '/api/check-data'
    const targetName = tab === 'kbli_check' ? 'kbli_checks' : 'database'

    setImportProgress({
      active: true,
      current: 0,
      total: totalRows,
      percent: 0,
      created: 0,
      updated: 0,
      statusText: `Menyiapkan pengunggahan ${totalRows} data ke ${targetName}...`,
      isFinished: false,
      error: null
    })

    // Batch size of 50 rows per network request for real-time progress feedback
    const BATCH_SIZE = 50
    let totalCreated = 0
    let totalUpdated = 0
    let totalProcessed = 0

    try {
      for (let i = 0; i < totalRows; i += BATCH_SIZE) {
        const chunk = allRows.slice(i, i + BATCH_SIZE)
        const chunkNum = Math.floor(i / BATCH_SIZE) + 1
        const totalChunks = Math.ceil(totalRows / BATCH_SIZE)

        setImportProgress(prev => prev ? {
          ...prev,
          statusText: `Mengunggah batch ${chunkNum} dari ${totalChunks} (${i + 1} - ${Math.min(i + BATCH_SIZE, totalRows)} dari ${totalRows} data)...`
        } : null)

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'import',
            rows: chunk,
            checkerName: currentUser?.username || currentUser?.name || 'Admin BPS',
            checkerUserId: currentUser?.id || null
          })
        })

        const result = await res.json()
        if (!res.ok) {
          throw new Error(result.error || `Gagal menyimpan batch ${chunkNum}`)
        }

        totalProcessed += chunk.length
        totalCreated += (result.created || 0)
        totalUpdated += (result.updated || 0)
        const pct = Math.min(100, Math.round((totalProcessed / totalRows) * 100))

        setImportProgress({
          active: true,
          current: totalProcessed,
          total: totalRows,
          percent: pct,
          created: totalCreated,
          updated: totalUpdated,
          statusText: pct >= 100
            ? `Berhasil menyimpan seluruh ${totalRows} data!`
            : `Menyimpan ${totalProcessed} dari ${totalRows} data (${pct}%)...`,
          isFinished: pct >= 100,
          error: null
        })
      }

      setImportProgress(prev => prev ? {
        ...prev,
        percent: 100,
        isFinished: true,
        statusText: `Selesai! Berhasil mengimpor ${totalProcessed} data (${totalCreated} data baru, ${totalUpdated} diperbarui).`
      } : null)

      fetchData(false)
    } catch (err: any) {
      console.error('Import error:', err)
      setImportProgress(prev => prev ? {
        ...prev,
        isFinished: false,
        error: err?.message || 'Terjadi kesalahan saat mengunggah data ke database.'
      } : null)
    } finally {
      setImportLoading(false)
    }
  }

  const activeCount = isServerPaginated
    ? serverTotal
    : (isLiveTab ? filteredCrossData.length : filteredRows.length)

  const totalCount = isServerPaginated
    ? serverTotalAll
    : (isLiveTab ? crossData.length : rows.length)

  const totalPages = Math.max(1, Math.ceil(activeCount / pageSize))
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages)
  const startIndex = activeCount === 0 ? 0 : (safeCurrentPage - 1) * pageSize
  const endIndex = isServerPaginated
    ? Math.min(startIndex + crossData.length, activeCount)
    : Math.min(startIndex + pageSize, activeCount)

  const paginatedCrossData = isServerPaginated
    ? crossData
    : filteredCrossData.slice(startIndex, endIndex)

  const paginatedRows = useMemo(() => {
    return filteredRows.slice(startIndex, endIndex)
  }, [filteredRows, startIndex, endIndex])

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow blue">DATA MANAGEMENT</p>
          <h1>{title}</h1>
          <p className="muted">
            {tab === 'kbli_check'
              ? 'Pengecekan data KBLI BPS Kabupaten Tuban langsung dari tabel kbli_checks (sinkronisasi database real-time).'
              : tab === 'kbli'
                ? 'Pengecekan cross table hasil penggabungan kbli_checks dan negative_ntb_checks dari database PostgreSQL.'
                : 'Satu tampilan pengecekan berdasarkan assignment_id.'}
          </p>
        </div>
        <button className="primary" onClick={() => setShowAddModal(true)}>
          <Plus /> Tambah Data
        </button>
      </div>

      <section className="panel table-panel">
        <div className="table-toolbar">
          <div className="search-box">
            <Search />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Cari assignment, nama usaha, KBLI, keterangan..."
            />
          </div>
          <select value={status} onChange={e => setStatus(e.target.value)}>
            <option>Semua</option>
            <option>Belum dicek</option>
            <option>Selesai</option>
          </select>
          {isLiveTab && (
            <select
              value={selectedKategori}
              onChange={e => setSelectedKategori(e.target.value)}
              title="Filter berdasarkan kategori usaha"
            >
              <option value="Semua Kategori">Semua Kategori</option>
              {availableCategories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          )}
          {isLiveTab && (
            <select
              value={selectedLevel3}
              onChange={e => setSelectedLevel3(e.target.value)}
              title="Filter berdasarkan Kecamatan"
            >
              <option value="Semua Level 3">Semua Kecamatan ({availableLevel3Codes.length})</option>
              {availableLevel3Codes.map(code => (
                <option key={code} value={code}>{code}</option>
              ))}
            </select>
          )}
          {isLiveTab && (
            <select
              value={selectedKeterangan}
              onChange={e => setSelectedKeterangan(e.target.value)}
              title="Filter berdasarkan keterangan"
            >
              <option value="Semua Keterangan">Semua Keterangan ({availableKeterangan.length})</option>
              {availableKeterangan.map(ket => (
                <option key={ket} value={ket}>{ket}</option>
              ))}
            </select>
          )}
          {isLiveTab && (
            <div className="live-sync-indicator" title="Sinkronisasi otomatis dengan database PostgreSQL secara berkala">
              <span className="live-dot" />
              <span>Real-time Sync</span>
            </div>
          )}
          {tab !== 'kbli_check' && (
            <button className="outline" onClick={downloadAllData} title="Unduh data tabel dalam format CSV">
              <Download /> Unduh Data ({activeCount})
            </button>
          )}
          {isLiveTab && (
            <>
              <input
                id="csv-file-input"
                type="file"
                accept=".csv"
                style={{ display: 'none' }}
                onChange={handleCsvImport}
              />
              <button
                className="outline"
                onClick={() => downloadCsvTemplate(tab === 'kbli_check' ? 'kbli_check' : 'kbli')}
                title="Unduh format template CSV resmi untuk import ke tabel database"
              >
                <FileSpreadsheet /> Unduh Template CSV
              </button>
              <button
                className="outline"
                onClick={() => document.getElementById('csv-file-input')?.click()}
                title="Import data CSV ke database PostgreSQL"
              >
                <Upload /> Import CSV
              </button>
            </>
          )}
        </div>

        {/* PROGRESS BAR STICKY TOP BANNER WHEN MODAL IS CLOSED */}
        {importProgress && importProgress.active && !importPreview && (
          <div style={{ padding: '10px 18px', background: '#eff6ff', borderBottom: '1px solid #bfdbfe', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <RotateCw size={16} className={importProgress.isFinished ? '' : 'spin-animation'} style={{ color: importProgress.isFinished ? '#10b981' : '#2563eb', flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600, color: '#1e3a8a', marginBottom: '5px' }}>
                <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                  {importProgress.statusText}
                </span>
                <span style={{ marginLeft: '8px' }}>{importProgress.percent}%</span>
              </div>
              <div className="upload-progress-bar-track" style={{ height: '7px' }}>
                <div
                  className={`upload-progress-bar-fill ${importProgress.isFinished ? 'success' : importProgress.error ? 'error' : 'running'}`}
                  style={{ width: `${importProgress.percent}%` }}
                />
              </div>
            </div>
            {importProgress.isFinished && (
              <button
                type="button"
                className="outline"
                style={{ height: '28px', fontSize: '11px', padding: '0 10px', background: 'white' }}
                onClick={() => setImportProgress(null)}
              >
                Tutup
              </button>
            )}
          </div>
        )}

        <div className="table-wrap combined-table">
          <table>
            <thead>
              <tr>
                <th>Detail</th>
                <th>assignment_id</th>
                <th>Nama usaha</th>
                <th>KBLI akhir</th>
                {tab === 'kbli_check' && <th>Kecamatan</th>}
                {tab === 'kbli_check' && <th>Keterangan</th>}
                <th>Link Fasih</th>
                <th>Pengecekan 1<br /><small>KBLI</small></th>
                {tab !== 'kbli_check' && (
                  <>
                    <th>Pengecekan 2<br /><small>NTB negatif</small></th>
                    <th>Pengecekan 3<br /><small>Kewajaran</small></th>
                  </>
                )}
                <th>Dicek oleh</th>
                <th>Tanggal cek</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && crossData.length === 0 ? (
                <tr>
                  <td colSpan={11} className="empty-users" style={{ padding: '42px 0' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                      <RotateCw className="spin-animation" style={{ width: 18, height: 18, color: 'var(--blue)' }} />
                      <span style={{ fontSize: '13px', fontWeight: 500, color: '#334155' }}>
                        Memuat data live dari database PostgreSQL
                        <span className="animated-dots">
                          <span>.</span>
                          <span>.</span>
                          <span>.</span>
                        </span>
                      </span>
                    </div>
                  </td>
                </tr>
              ) : isLiveTab ? (
                paginatedCrossData.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="empty-users" style={{ padding: '32px 0' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                        <span>Tidak ada data yang cocok dengan filter atau pencarian.</span>
                        {(query || selectedKategori !== 'Semua Kategori' || selectedLevel3 !== 'Semua Level 3' || selectedKeterangan !== 'Semua Keterangan' || status !== 'Semua') && (
                          <button
                            className="outline"
                            onClick={() => {
                              setQuery('')
                              setSelectedKategori('Semua Kategori')
                              setSelectedLevel3('Semua Level 3')
                              setSelectedKeterangan('Semua Keterangan')
                              setStatus('Semua')
                            }}
                            style={{ fontSize: '12px', padding: '4px 12px', cursor: 'pointer' }}
                          >
                            Reset Filter & Pencarian
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedCrossData.map((item, rowIndex) => {
                    const id = item.assignmentId
                    const rowKey = `${id}-${rowIndex}`
                    const check = checks[id] || item.check || { kbli: false, ntb: false, kewajaran: false }
                    const isExpanded = expandedRow === rowKey
                    const rowStatus = item.status || (isComplete(id) ? 'Selesai Dicek' : 'Belum Dicek')

                    return (
                      <Fragment key={rowKey}>
                        <tr>
                          <td>
                            <button
                              className="detail-toggle"
                              aria-label={`Detail ${id}`}
                              aria-expanded={isExpanded}
                              onClick={() => setExpandedRow(isExpanded ? null : rowKey)}
                            >
                              <ChevronDown className={isExpanded ? 'rotated' : ''} />
                            </button>
                          </td>
                          <td><strong>{id}</strong></td>
                          <td>{item.namaUsaha}</td>
                          <td>{item.kbliAkhir}</td>
                          {tab === 'kbli_check' && (
                            <td>
                              <span style={{
                                display: 'inline-block',
                                padding: '2px 8px',
                                borderRadius: '4px',
                                background: '#f1f5f9',
                                color: '#1e293b',
                                fontSize: '11.5px',
                                fontWeight: 500,
                                border: '1px solid #e2e8f0',
                                whiteSpace: 'nowrap'
                              }}>
                                {item.level3FullCode || item.kbli?.level3FullCode || '-'}
                              </span>
                            </td>
                          )}
                          {tab === 'kbli_check' && (
                            <td>
                              <span style={{
                                display: 'inline-block',
                                padding: '2px 8px',
                                borderRadius: '4px',
                                background: '#f8fafc',
                                color: '#334155',
                                fontSize: '11.5px',
                                fontWeight: 500,
                                border: '1px solid #e2e8f0',
                                maxWidth: '200px',
                                textOverflow: 'ellipsis',
                                overflow: 'hidden',
                                whiteSpace: 'nowrap',
                                verticalAlign: 'middle'
                              }} title={item.keterangan || item.kbli?.keterangan || '-'}>
                                {item.keterangan || item.kbli?.keterangan || '-'}
                              </span>
                            </td>
                          )}
                          <td>
                            {item.linkFasih && item.linkFasih !== '-' ? (
                              <a
                                className="fasih-link"
                                href={item.linkFasih}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`Buka tautan Fasih ${id}`}
                                title="Buka tautan Fasih"
                              >
                                <Eye />
                              </a>
                            ) : '-'}
                          </td>
                          {(tab === 'kbli_check' ? (['kbli'] as const) : (['kbli', 'ntb', 'kewajaran'] as const)).map(key => (
                            <td key={key}>
                              <label className="check-cell">
                                <input
                                  type="checkbox"
                                  checked={Boolean(check[key])}
                                  onChange={() => updateCheck(id, key)}
                                />
                                <span>{check[key] ? 'Sudah' : '-'}</span>
                              </label>
                            </td>
                          ))}
                          <td>{check.checkedBy || '-'}</td>
                          <td>{check.checkedAt || '-'}</td>
                          <td>
                            <span className={`status-badge ${rowStatus.toLowerCase().includes('selesai') ? 'selesai' :
                              rowStatus.toLowerCase().includes('sedang') ? 'sedang' :
                                rowStatus.toLowerCase().includes('perlu') ? 'konfirmasi' : 'belum'
                              }`}>
                              {rowStatus}
                            </span>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="details-row" key={`${rowKey}-details`}>
                            <td colSpan={11}>
                              <CrossTableDetail
                                item={item}
                                onEdit={() => setEditItem(item)}
                                onDownload={tab === 'kbli_check' ? undefined : () => downloadSingleRow(item)}
                              />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })
                )
              ) : (
                paginatedRows.map((row, rowIndex) => {
                  const id = row[2] || row[0]
                  const rowKey = `${id}-${rowIndex}`
                  const check = checks[id] || { kbli: false, ntb: false, kewajaran: false }
                  const isExpanded = expandedRow === rowKey

                  return (
                    <Fragment key={rowKey}>
                      <tr>
                        <td>
                          <button
                            className="detail-toggle"
                            aria-label={`Detail ${id}`}
                            aria-expanded={isExpanded}
                            onClick={() => setExpandedRow(isExpanded ? null : rowKey)}
                          >
                            <ChevronDown className={isExpanded ? 'rotated' : ''} />
                          </button>
                        </td>
                        <td><strong>{id}</strong></td>
                        <td>{row[3] || row[1]}</td>
                        <td>{row[5] || row[3]}</td>
                        <td>
                          {row[13] && row[13] !== '-' ? (
                            <a
                              className="fasih-link"
                              href={row[13]}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Buka tautan Fasih ${id}`}
                              title="Buka tautan Fasih"
                            >
                              <Eye />
                            </a>
                          ) : '-'}
                        </td>
                        {(['kbli', 'ntb', 'kewajaran'] as const).map(key => (
                          <td key={key}>
                            <label className="check-cell">
                              <input
                                type="checkbox"
                                checked={Boolean(check[key])}
                                onChange={() => updateCheck(id, key)}
                              />
                              <span>{check[key] ? 'Sudah' : '-'}</span>
                            </label>
                          </td>
                        ))}
                        <td>{check.checkedBy || '-'}</td>
                        <td>{check.checkedAt || '-'}</td>
                      </tr>
                      {isExpanded && (
                        <tr className="details-row" key={`${rowKey}-details`}>
                          <td colSpan={10}>
                            <div className="details-grid">
                              {columns.map((column, colIdx) => (
                                <div key={column}>
                                  <small>{column}</small>
                                  <strong>{row[colIdx] || '-'}</strong>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <span>
              Menampilkan {activeCount === 0 ? 0 : startIndex + 1} - {endIndex} dari {activeCount} assignment
              {activeCount !== totalCount && ` (total ${totalCount})`}
            </span>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <label htmlFor="pageSizeSelect" style={{ fontSize: '11px', color: '#667d93' }}>Tampilkan:</label>
              <select
                id="pageSizeSelect"
                value={pageSize}
                onChange={e => {
                  setPageSize(Number(e.target.value))
                  setCurrentPage(1)
                }}
                style={{
                  border: '1px solid #d3dfe9',
                  borderRadius: '6px',
                  padding: '3px 8px',
                  fontSize: '11px',
                  background: 'white',
                  color: 'var(--ink)',
                  cursor: 'pointer'
                }}
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
              <span style={{ fontSize: '11px', color: '#667d93' }}>per halaman</span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              className="page-btn"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={safeCurrentPage <= 1}
              title="Halaman Sebelumnya"
              style={{ opacity: safeCurrentPage <= 1 ? 0.4 : 1, cursor: safeCurrentPage <= 1 ? 'not-allowed' : 'pointer', width: 'auto', padding: '0 8px' }}
            >
              ← Prev
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - safeCurrentPage) <= 1)
              .reduce<(number | string)[]>((acc, p, idx, arr) => {
                if (idx > 0 && typeof arr[idx - 1] === 'number' && (p as number) - (arr[idx - 1] as number) > 1) {
                  acc.push('...')
                }
                acc.push(p)
                return acc
              }, [])
              .map((p, idx) => {
                if (p === '...') {
                  return <span key={`ellipsis-${idx}`} style={{ padding: '0 4px', color: '#889eb2', fontSize: '11px' }}>...</span>
                }
                return (
                  <button
                    key={`page-${p}`}
                    className={`page-btn ${safeCurrentPage === p ? 'selected' : ''}`}
                    onClick={() => setCurrentPage(Number(p))}
                    style={{ cursor: 'pointer' }}
                  >
                    {p}
                  </button>
                )
              })
            }
            <button
              className="page-btn"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={safeCurrentPage >= totalPages}
              title="Halaman Berikutnya"
              style={{ opacity: safeCurrentPage >= totalPages ? 0.4 : 1, cursor: safeCurrentPage >= totalPages ? 'not-allowed' : 'pointer', width: 'auto', padding: '0 8px' }}
            >
              Next →
            </button>
          </div>
        </div>
      </section>

      {/* MODAL EDIT DATA BARIS */}
      {editItem && (
        <div className="modal-backdrop" onClick={() => setEditItem(null)}>
          <div className="user-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '620px' }}>
            <div className="modal-head">
              <div>
                <p className="eyebrow blue">PERBARUI DATABASE</p>
                <h2>Edit Data: {editItem.assignmentId}</h2>
              </div>
              <button className="close-modal" onClick={() => setEditItem(null)}><X /></button>
            </div>
            <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-grid">
                <label>Assignment ID
                  <input value={editItem.assignmentId} disabled style={{ background: '#f5f7fa', color: '#688096' }} />
                </label>
                <label>Nama Usaha *
                  <input name="namaUsaha" required defaultValue={editItem.namaUsaha} />
                </label>
              </div>
              <div className="form-grid">
                <label>Nama di Prelist
                  <input name="namaDiPrelist" defaultValue={editItem.kbli?.namaDiPrelist || editItem.namaDiPrelist || ''} />
                </label>
                <label>KBLI Akhir
                  <input name="kbliAkhir" defaultValue={editItem.kbliAkhir} />
                </label>
              </div>
              <div className="form-grid">
                <label>Kategori
                  <input name="kategori" defaultValue={editItem.kbli?.kategori || editItem.kategori || editItem.ntb?.kategori || ''} />
                </label>
                <label>Kategori 2025
                  <input name="kategori2025" defaultValue={editItem.kbli?.kategori2025 || editItem.kategori2025 || ''} />
                </label>
              </div>
              <div className="form-grid">
                <label>Perbaikan KBLI
                  <input name="perbaikanKbli" defaultValue={editItem.kbli?.perbaikanKbli || editItem.perbaikanKbli || ''} placeholder="Contoh: 47111" />
                </label>
                <label>Status KBLI
                  <select name="status" defaultValue={editItem.kbli?.status || 'Belum Dicek'}>
                    <option value="Belum Dicek">Belum Dicek</option>
                    <option value="Perlu Konfirmasi">Perlu Konfirmasi</option>
                    <option value="Selesai Dicek">Selesai Dicek</option>
                  </select>
                </label>
              </div>
              <label>Kegiatan Utama
                <input name="kegUtama" defaultValue={editItem.kbli?.kegUtama || editItem.kegUtama || ''} />
              </label>
              <label>Keterangan
                <input name="keterangan" defaultValue={editItem.kbli?.keterangan || editItem.keterangan || editItem.ntb?.catatan || ''} />
              </label>
              <label>Link Fasih (URL)
                <input name="linkFasih" defaultValue={editItem.linkFasih} />
              </label>
              <div className="modal-actions">
                <button type="button" className="outline" onClick={() => setEditItem(null)}>Batal</button>
                <button type="submit" className="primary" disabled={formLoading}>
                  {formLoading ? 'Menyimpan...' : 'Perbarui Database'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH DATA ASSIGNMENT */}
      {showAddModal && (
        <div className="modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="user-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '620px' }}>
            <div className="modal-head">
              <div>
                <p className="eyebrow blue">DATA BARU</p>
                <h2>Tambah Assignment ke Database</h2>
              </div>
              <button className="close-modal" onClick={() => setShowAddModal(false)}><X /></button>
            </div>
            <form onSubmit={handleAddAssignment} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-grid">
                <label>Assignment ID *
                  <input name="assignmentId" required placeholder="Contoh: TBN-00130" />
                </label>
                <label>Nama Usaha *
                  <input name="namaUsaha" required placeholder="Contoh: Toko Berkah Baru" />
                </label>
              </div>
              <div className="form-grid">
                <label>KBLI Akhir
                  <input name="kbliAkhir" placeholder="Contoh: 47111" />
                </label>
                <label>Kategori
                  <input name="kategori" defaultValue="Perdagangan" placeholder="Contoh: Perdagangan" />
                </label>
              </div>
              <div className="form-grid">
                <label>Nilai Tambah (NTB)
                  <input name="nilaiTambah" defaultValue="0" placeholder="Contoh: 2.500.000 atau 0" />
                </label>
                <label>R27A Omzet
                  <input name="r27aOmzet" defaultValue="0" placeholder="Contoh: 10.000.000" />
                </label>
              </div>
              <label>Kegiatan Utama (KBLI)
                <input name="kegUtama" placeholder="Deskripsi aktivitas usaha" />
              </label>
              <label>Catatan (NTB)
                <input name="catatan" placeholder="Catatan konfirmasi atau validasi lapangan" />
              </label>
              <label>Link Fasih (URL)
                <input name="linkFasih" placeholder="https://fasih.bps.go.id/survey/..." />
              </label>
              <div className="modal-actions">
                <button type="button" className="outline" onClick={() => setShowAddModal(false)}>Batal</button>
                <button type="submit" className="primary" disabled={formLoading}>
                  {formLoading ? 'Menyimpan...' : 'Simpan ke Database'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PREVIEW IMPORT CSV */}
      {importPreview && (
        <div className="modal-backdrop" onClick={() => !importLoading && setImportPreview(null)}>
          <div className="user-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '780px', width: '95%' }}>
            <div className="modal-head">
              <div>
                <p className="eyebrow blue">IMPORT CSV DATABASE</p>
                <h2>Import Data ke Tabel {tab === 'kbli_check' ? 'kbli_checks' : 'Database'}</h2>
              </div>
              {!importLoading && (
                <button className="close-modal" onClick={() => setImportPreview(null)} aria-label="Tutup modal import"><X /></button>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="import-summary-grid">
                <div className="import-stat-card">
                  <span className="stat-label">Nama File</span>
                  <strong className="stat-value">{importPreview.fileName}</strong>
                </div>
                <div className="import-stat-card">
                  <span className="stat-label">Format Pemisah</span>
                  <strong className="stat-value">{importPreview.delimiter}</strong>
                </div>
                <div className="import-stat-card">
                  <span className="stat-label">Baris Valid</span>
                  <strong className="stat-value accent">{importPreview.totalRows} Assignment</strong>
                </div>
                <div className="import-stat-card">
                  <span className="stat-label">Target Tabel</span>
                  <strong className="stat-value blue">Tabel {importPreview.targetTable}</strong>
                </div>
              </div>

              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px 14px', fontSize: '12px', color: '#475569' }}>
                <strong style={{ color: '#0f172a' }}>Info Sinkronisasi: </strong>
                Data akan disimpan langsung ke tabel <code>{tab === 'kbli_check' ? 'kbli_checks' : 'database'}</code>. Jika <code>assignment_id</code> sudah ada di database, baris tersebut akan <strong>diperbarui (update)</strong>. Jika belum ada, akan <strong>ditambahkan (insert)</strong> sebagai baris baru.
              </div>

              <div>
                <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--ink)', marginBottom: '8px' }}>
                  Preview Data ({Math.min(5, importPreview.previewRows.length)} dari {importPreview.totalRows} baris):
                </p>
                <div className="preview-table-wrap">
                  <table className="preview-mini-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>assignment_id</th>
                        <th>Nama Usaha</th>
                        <th>KBLI Akhir</th>
                        <th>Kategori</th>
                        <th>Kegiatan Utama / Keterangan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {importPreview.previewRows.map((r, idx) => {
                        const map = new Map<string, string>()
                        for (const [k, v] of Object.entries(r)) {
                          map.set(k.toLowerCase().replace(/[^a-z0-9]/g, ''), String(v))
                        }
                        const aid = map.get('assignmentid') || map.get('id') || '-'
                        const nama = map.get('namausaha') || map.get('nama') || '-'
                        const kbli = map.get('kbliakhir') || map.get('kbli') || '-'
                        const kat = map.get('kategori') || map.get('kategori2025') || '-'
                        const ket = map.get('kegiatanutama') || map.get('kegutama') || map.get('keterangan') || map.get('catatan') || '-'
                        return (
                          <tr key={idx}>
                            <td>{idx + 1}</td>
                            <td><strong>{aid}</strong></td>
                            <td>{nama}</td>
                            <td>{kbli}</td>
                            <td>{kat}</td>
                            <td><small>{ket}</small></td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', padding: '10px 14px', background: '#f1f5f9', borderRadius: '6px' }}>
                <span style={{ fontSize: '11px', color: '#475569' }}>
                  Format CSV belum sesuai? Anda dapat mengunduh format template resmi kami:
                </span>
                <button
                  type="button"
                  className="outline"
                  style={{ height: '30px', fontSize: '11px', padding: '0 10px', gap: '6px', background: 'white' }}
                  onClick={() => downloadCsvTemplate(tab === 'kbli_check' ? 'kbli_check' : 'kbli')}
                >
                  <FileSpreadsheet size={13} /> Unduh Template CSV
                </button>
              </div>

              {/* PROGRESS BAR WHILE UPLOADING DATA */}
              {importProgress && importProgress.active && (
                <div className="upload-progress-box">
                  <div className="upload-progress-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {importProgress.isFinished ? (
                        <CheckCircle2 size={18} style={{ color: '#10b981' }} />
                      ) : importProgress.error ? (
                        <AlertCircle size={18} style={{ color: '#ef4444' }} />
                      ) : (
                        <RotateCw size={18} className="spin-animation" style={{ color: '#2563eb' }} />
                      )}
                      <strong style={{ fontSize: '13px', color: importProgress.error ? '#b91c1c' : '#0f172a' }}>
                        {importProgress.isFinished
                          ? 'Import Data Selesai & Berhasil!'
                          : importProgress.error
                            ? 'Proses Upload Terhenti'
                            : `Menyimpan Data ke Tabel ${tab === 'kbli_check' ? 'kbli_checks' : 'Database'}...`}
                      </strong>
                    </div>
                    <span className={`upload-progress-pill ${importProgress.isFinished ? 'success' : importProgress.error ? 'error' : 'running'}`}>
                      {importProgress.percent}%
                    </span>
                  </div>

                  <div className="upload-progress-bar-track">
                    <div
                      className={`upload-progress-bar-fill ${importProgress.isFinished ? 'success' : importProgress.error ? 'error' : 'running'}`}
                      style={{ width: `${importProgress.percent}%` }}
                    />
                  </div>

                  <div className="upload-progress-meta">
                    <span className="upload-progress-status">
                      {importProgress.error ? importProgress.error : importProgress.statusText}
                    </span>
                    <span className="upload-progress-stats">
                      {importProgress.current} / {importProgress.total} Baris ({importProgress.created} baru, {importProgress.updated} diperbarui)
                    </span>
                  </div>
                </div>
              )}

              <div className="modal-actions" style={{ marginTop: '6px' }}>
                {importProgress?.isFinished ? (
                  <button
                    type="button"
                    className="primary"
                    style={{ background: '#059669', borderColor: '#059669', display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto' }}
                    onClick={() => {
                      setImportPreview(null)
                      setImportProgress(null)
                    }}
                  >
                    <CheckCircle2 size={16} />
                    <span>Selesai & Tutup ({importProgress.total} Data)</span>
                  </button>
                ) : importProgress?.error ? (
                  <>
                    <button
                      type="button"
                      className="outline"
                      onClick={() => {
                        setImportPreview(null)
                        setImportProgress(null)
                      }}
                    >
                      Tutup
                    </button>
                    <button
                      type="button"
                      className="primary"
                      onClick={executeImport}
                      style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                      <RotateCw size={14} />
                      <span>Coba Lagi</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="outline"
                      disabled={importLoading}
                      onClick={() => {
                        setImportPreview(null)
                        setImportProgress(null)
                      }}
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      className="primary"
                      disabled={importLoading}
                      onClick={executeImport}
                      style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                      {importLoading ? (
                        <>
                          <RotateCw size={14} className="spin-animation" />
                          <span>Menyimpan ({importProgress?.percent || 0}%)...</span>
                        </>
                      ) : (
                        <>
                          <Upload size={14} />
                          <span>Simpan {importPreview.totalRows} Data ke Database</span>
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

interface ProgressUser {
  id: string
  name: string
  username: string
  email: string
  role: string
  bidang: string
  initials: string
  target: number
  assignedDirect: number
  selesai: number
  pending: number
  percent: number
  checkKbli: number
  checkNtb: number
  checkKewajaran: number
  lastCheckedAt: string
  statusPerformance: 'Selesai' | 'Sedang Berjalan' | 'Belum Mulai'
}

interface ProgressSummary {
  totalAssignments: number
  totalOfficers: number
  activeOfficers: number
  totalChecked: number
  totalPending: number
  unassignedCount: number
  overallPercent: number
  defaultQuota: number
}

interface KecamatanOption {
  code: string
  name: string
  total: number
}

function ProgressCheckPage({
  currentUser,
  onNavigateToKbliCheck,
}: {
  currentUser?: any
  onNavigateToKbliCheck: (officerFilter: string) => void
}) {
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState<ProgressUser[]>([])
  const [summary, setSummary] = useState<ProgressSummary | null>(null)
  const [kecamatanList, setKecamatanList] = useState<KecamatanOption[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('Semua Peran')
  const [bidangFilter, setBidangFilter] = useState('Semua Bidang')
  const [statusFilter, setStatusFilter] = useState('Semua Status')
  const [allocateModal, setAllocateModal] = useState(false)
  const [selectedTargetUser, setSelectedTargetUser] = useState<ProgressUser | null>(null)
  const [allocateCount, setAllocateCount] = useState(500)
  const [allocateKecamatan, setAllocateKecamatan] = useState('Semua')
  const [submittingAllocate, setSubmittingAllocate] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const fetchData = async (isManual = false) => {
    try {
      setLoading(true)
      const res = await fetch(`/api/progress-check?_t=${Date.now()}`, { cache: 'no-store' })
      if (!res.ok) throw new Error('Gagal memuat data progress')
      const data = await res.json()
      if (data.ok) {
        setUsers(data.users || [])
        setSummary(data.summary || null)
        setKecamatanList(data.kecamatanList || [])
      }
    } catch (err) {
      console.error('Error loading progress check data:', err)
      if (isManual) alert('Gagal memuat data progress check dari database.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 4000)
  }

  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const matchSearch = `${u.name} ${u.username} ${u.email} ${u.bidang} ${u.role}`.toLowerCase().includes(searchQuery.toLowerCase())
      const matchRole = roleFilter === 'Semua Peran' || u.role === roleFilter
      const matchBidang = bidangFilter === 'Semua Bidang' || u.bidang === bidangFilter
      const matchStatus = statusFilter === 'Semua Status' || u.statusPerformance === statusFilter
      return matchSearch && matchRole && matchBidang && matchStatus
    })
  }, [users, searchQuery, roleFilter, bidangFilter, statusFilter])

  const exportProgressCsv = () => {
    const headers = [
      'No',
      'Nama Petugas',
      'Username',
      'Email',
      'Role',
      'Bidang',
      'Target / Alokasi',
      'Sudah Dicek',
      'Belum Dicek',
      'Persentase Selesai (%)',
      'KBLI Selesai',
      'NTB Selesai',
      'Kewajaran Selesai',
      'Terakhir Cek',
      'Status Kinerja'
    ]
    const rows = filteredUsers.map((u, i) => [
      i + 1,
      `"${(u.name || '').replace(/"/g, '""')}"`,
      `"${u.username || ''}"`,
      `"${u.email || ''}"`,
      `"${u.role || ''}"`,
      `"${u.bidang || ''}"`,
      u.target,
      u.selesai,
      u.pending,
      `${u.percent}%`,
      u.checkKbli,
      u.checkNtb,
      u.checkKewajaran,
      `"${u.lastCheckedAt || '-'}"`,
      `"${u.statusPerformance}"`
    ])
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `rekap_progress_check_bps_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleOpenAllocate = (user?: ProgressUser) => {
    setSelectedTargetUser(user || users[0] || null)
    setAllocateCount(500)
    setAllocateKecamatan('Semua')
    setAllocateModal(true)
  }

  const submitAllocate = async () => {
    if (!selectedTargetUser) return
    setSubmittingAllocate(true)
    try {
      const res = await fetch('/api/progress-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'allocate',
          userId: selectedTargetUser.id,
          count: allocateCount,
          level3Code: allocateKecamatan,
          adminName: currentUser?.name || currentUser?.username || 'Admin'
        })
      })
      const data = await res.json()
      if (res.ok) {
        setAllocateModal(false)
        fetchData()
        showToast(data.message || `Berhasil mengalokasikan tugas ke ${selectedTargetUser.name}`)
      } else {
        alert(data.error || 'Gagal mengalokasikan tugas')
      }
    } catch {
      alert('Terjadi kesalahan koneksi saat mengalokasikan tugas')
    } finally {
      setSubmittingAllocate(false)
    }
  }

  return (
    <>
      {toastMessage && (
        <div style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 9999,
          background: '#0f172a',
          color: 'white',
          padding: '12px 20px',
          borderRadius: '8px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.25)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: '13px',
          fontWeight: 500,
        }}>
          <CheckCircle2 size={16} style={{ color: '#10b981' }} />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="page-heading">
        <div>
          <p className="eyebrow blue">MONITORING & EVALUASI</p>
          <h1>Progress Check</h1>
          <p className="muted">Pantau progres dan performa pemeriksaan data kualitas per petugas BPS Kabupaten Tuban secara live.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button className="outline" onClick={() => fetchData(true)} disabled={loading} title="Segarkan data progress dari PostgreSQL">
            <RotateCw className={loading ? 'spin-animation' : ''} />
            <span>Segarkan</span>
          </button>
          <button className="outline" onClick={exportProgressCsv} title="Unduh rekapitulasi ke format CSV">
            <Download />
            <span>Unduh Rekap</span>
          </button>
          <button className="primary" onClick={() => handleOpenAllocate()} title="Alokasikan data tugas ke petugas">
            <UserRoundCheck />
            <span>Alokasi Tugas</span>
          </button>
        </div>
      </div>

      <div className="stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginBottom: '22px' }}>
        <div className="stat stat-blue">
          <div className="stat-icon"><Users /></div>
          <div>
            <p>Total Petugas BPS</p>
            <h2>{summary?.totalOfficers || 0}</h2>
            <span>{summary?.activeOfficers || 0} aktif memeriksa</span>
          </div>
        </div>
        <div className="stat stat-blue">
          <div className="stat-icon"><Database /></div>
          <div>
            <p>Total Tugas Assignment</p>
            <h2>{(summary?.totalAssignments || 0).toLocaleString('id-ID')}</h2>
            <em style={{ fontSize: '11px', color: '#64748b' }}>{(summary?.unassignedCount || 0).toLocaleString('id-ID')} belum dialokasikan</em>
          </div>
        </div>
        <div className="stat stat-green">
          <div className="stat-icon"><CheckCircle2 /></div>
          <div>
            <p>Sudah Selesai Dicek</p>
            <h2>{(summary?.totalChecked || 0).toLocaleString('id-ID')}</h2>
            <span>{(summary?.totalPending || 0).toLocaleString('id-ID')} data tersisa</span>
          </div>
        </div>
        <div className="stat stat-orange">
          <div className="stat-icon"><BarChart3 /></div>
          <div>
            <p>Progres Keseluruhan</p>
            <h2>{summary?.overallPercent || 0}%</h2>
            <span>Rata-rata target BPS</span>
          </div>
        </div>
      </div>

      <section className="panel table-panel">
        <div className="table-toolbar" style={{ flexWrap: 'wrap' }}>
          <div className="search-box">
            <Search />
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Cari nama petugas, username, bidang..."
            />
          </div>
          <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
            <option>Semua Peran</option>
            <option>Administrator</option>
            <option>Petugas Kualitas</option>
            <option>Reviewer</option>
          </select>
          <select value={bidangFilter} onChange={e => setBidangFilter(e.target.value)}>
            <option>Semua Bidang</option>
            <option>Distribusi</option>
            <option>Produksi</option>
            <option>Sosial</option>
            <option>Nerwilis</option>
            <option>PLS</option>
            <option>Umum</option>
          </select>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option>Semua Status</option>
            <option>Selesai</option>
            <option>Sedang Berjalan</option>
            <option>Belum Mulai</option>
          </select>
          {(searchQuery || roleFilter !== 'Semua Peran' || bidangFilter !== 'Semua Bidang' || statusFilter !== 'Semua Status') && (
            <button
              className="outline"
              onClick={() => {
                setSearchQuery('')
                setRoleFilter('Semua Peran')
                setBidangFilter('Semua Bidang')
                setStatusFilter('Semua Status')
              }}
              style={{ padding: '0 10px', fontSize: '11px', cursor: 'pointer' }}
            >
              Reset Filter
            </button>
          )}
        </div>

        <div className="table-wrap">
          <table style={{ width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: 45, textAlign: 'center' }}>No</th>
                <th>Petugas</th>
                <th>Peran & Bidang</th>
                <th>Target / Alokasi</th>
                <th>Sudah Dicek</th>
                <th>Belum Dicek</th>
                <th style={{ minWidth: 160 }}>Progres (%)</th>
                <th>Rincian Cek</th>
                <th>Terakhir Cek</th>
                <th>Status</th>
                <th style={{ textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={11} className="empty-users" style={{ padding: '42px 0' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                      <RotateCw className="spin-animation" style={{ width: 18, height: 18, color: 'var(--blue)' }} />
                      <span style={{ fontSize: '13px', fontWeight: 500, color: '#334155' }}>
                        Memuat data progress check dari PostgreSQL
                        <span className="animated-dots">
                          <span>.</span>
                          <span>.</span>
                          <span>.</span>
                        </span>
                      </span>
                    </div>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={11} className="empty-users" style={{ padding: '36px 0' }}>
                    Tidak ada petugas yang cocok dengan filter atau pencarian.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u, idx) => (
                  <tr key={u.id}>
                    <td style={{ textAlign: 'center', fontWeight: 600, color: '#64748b' }}>{idx + 1}</td>
                    <td>
                      <div className="officer-cell">
                        <div className="avatar soft">{u.initials}</div>
                        <div className="officer-cell-info">
                          <strong>{u.name}</strong>
                          <span>@{u.username} • {u.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
                        <span className="badge-tag" style={{ background: '#eff6ff', color: '#1e40af', borderColor: '#dbeafe' }}>
                          {u.role}
                        </span>
                        <span className="badge-tag">
                          {u.bidang}
                        </span>
                      </div>
                    </td>
                    <td>
                      <strong style={{ fontSize: '13px', color: '#1e293b' }}>
                        {u.target.toLocaleString('id-ID')}
                      </strong>
                      <small style={{ display: 'block', fontSize: '10px', color: '#94a3b8' }}>
                        {u.assignedDirect > 0 ? '(Penugasan Riil)' : '(Target Kuota)'}
                      </small>
                    </td>
                    <td>
                      <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#059669', fontSize: '13px' }}>
                        <CheckCircle2 size={14} />
                        {u.selesai.toLocaleString('id-ID')}
                      </strong>
                    </td>
                    <td>
                      <span style={{ color: u.pending > 0 ? '#d97706' : '#64748b', fontWeight: 600 }}>
                        {u.pending.toLocaleString('id-ID')}
                      </span>
                    </td>
                    <td>
                      <div className="progress-bar-cell">
                        <div className="progress-bar-header">
                          <span style={{ color: u.percent === 100 ? '#059669' : u.percent > 0 ? '#2563eb' : '#64748b' }}>
                            {u.percent}%
                          </span>
                          <small style={{ color: '#94a3b8', fontWeight: 500 }}>
                            {u.selesai}/{u.target}
                          </small>
                        </div>
                        <div className="progress-bar-track">
                          <div
                            className={`progress-bar-fill ${u.percent === 100 ? 'done' : u.percent > 0 ? 'in-progress' : 'inactive'}`}
                            style={{ width: `${Math.max(u.percent, u.selesai > 0 ? 5 : 0)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="tags-group">
                        <span className="badge-tag" title="Pengecekan KBLI yang diselesaikan">
                          KBLI: <strong>{u.checkKbli}</strong>
                        </span>
                        <span className="badge-tag" title="Pengecekan NTB Negatif yang diselesaikan">
                          NTB: <strong>{u.checkNtb}</strong>
                        </span>
                        <span className="badge-tag" title="Pengecekan Kewajaran yang diselesaikan">
                          Kewaj: <strong>{u.checkKewajaran}</strong>
                        </span>
                      </div>
                    </td>
                    <td style={{ fontSize: '11px', color: '#64748b' }}>
                      {u.lastCheckedAt}
                    </td>
                    <td>
                      <span className={`badge ${u.statusPerformance === 'Selesai' ? 'done' : u.statusPerformance === 'Sedang Berjalan' ? 'in-progress' : 'inactive'}`}>
                        {u.statusPerformance}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          className="btn-table-action"
                          onClick={() => onNavigateToKbliCheck(u.username || u.name)}
                          title={`Lihat data yang dicek oleh @${u.username} di tabel KBLI Check`}
                        >
                          <Eye /> Lihat Data
                        </button>
                        <button
                          className="btn-table-action"
                          onClick={() => handleOpenAllocate(u)}
                          title={`Alokasikan data tugas ke ${u.name}`}
                          style={{ borderColor: '#cbd5e1', color: '#475569' }}
                        >
                          <Plus /> Tugas
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>Menampilkan {filteredUsers.length} dari {users.length} petugas</span>
          <span className="muted">Sinkronisasi data riil dari tabel kbli_checks & assignment_checks</span>
        </div>
      </section>

      {allocateModal && (
        <div className="modal-backdrop" onClick={() => setAllocateModal(false)}>
          <div className="user-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <p className="eyebrow blue">ALOKASI PENUGASAN</p>
                <h2>Tugaskan Data ke Petugas</h2>
              </div>
              <button className="close-modal" onClick={() => setAllocateModal(false)}><X /></button>
            </div>

            <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px', color: '#475569' }}>
              Tersedia <strong>{(summary?.unassignedCount || 0).toLocaleString('id-ID')} data belum dialokasikan</strong> (berstatus SYSTEM) di database PostgreSQL yang siap dibagikan ke petugas.
            </div>

            <label>
              Pilih Petugas Tujuan
              <select
                value={selectedTargetUser?.id || ''}
                onChange={e => {
                  const target = users.find(u => u.id === e.target.value) || null
                  setSelectedTargetUser(target)
                }}
              >
                {users.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.name} (@{u.username}) — {u.bidang} ({u.role})
                  </option>
                ))}
              </select>
            </label>

            <div className="form-grid">
              <label>
                Jumlah Data Tugas
                <input
                  type="number"
                  min={1}
                  max={summary?.unassignedCount || 10000}
                  value={allocateCount}
                  onChange={e => setAllocateCount(Math.max(1, parseInt(e.target.value || '1', 10)))}
                  placeholder="Contoh: 500"
                />
              </label>

              <label>
                Kecamatan (Opsional)
                <select
                  value={allocateKecamatan}
                  onChange={e => setAllocateKecamatan(e.target.value)}
                >
                  <option value="Semua">Semua Kecamatan</option>
                  {kecamatanList.map(k => (
                    <option key={k.code} value={k.code}>
                      {k.code} - {k.name} ({k.total} data)
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="modal-actions">
              <button className="outline" onClick={() => setAllocateModal(false)} disabled={submittingAllocate}>
                Batal
              </button>
              <button className="primary" onClick={submitAllocate} disabled={submittingAllocate || !selectedTargetUser}>
                {submittingAllocate ? (
                  <>
                    <RotateCw className="spin-animation" style={{ width: 14, height: 14 }} />
                    <span>Mengalokasikan...</span>
                  </>
                ) : (
                  <>
                    <UserRoundCheck style={{ width: 14, height: 14 }} />
                    <span>Tugaskan {allocateCount.toLocaleString('id-ID')} Data</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function UsersPage({ currentUser }: { currentUser?: any }) {
  type UserObj = { id: string; initials: string; name: string; email: string; username?: string; role: string; status: string; bidang: string; allowedMenus: Tab[] | null }
  const [users, setUsers] = useState<UserObj[]>([])
  const [query, setQuery] = useState(''); const [role, setRole] = useState('Semua peran'); const [modal, setModal] = useState(false); const [editing, setEditing] = useState<number | null>(null); const [menu, setMenu] = useState<number | null>(null)
  const [form, setForm] = useState({ name: '', email: '', username: '', password: '', bidang: 'Distribusi', role: 'Petugas Lapangan', status: 'Aktif' })
  const [accessModalUser, setAccessModalUser] = useState<UserObj | null>(null)
  const [accessDraft, setAccessDraft] = useState<Tab[]>([])
  const [accessSaving, setAccessSaving] = useState(false)

  const loginRole = String(currentUser?.role || '')

  useEffect(() => {
    fetch(`/api/users?loginRole=${encodeURIComponent(loginRole)}`).then(async response => {
      if (!response.ok) throw new Error('Gagal memuat pengguna');
      const data = await response.json();
      setUsers(data.map((u: any) => ({
        id: u.id,
        initials: (u.name || u.username || 'U').slice(0, 2).toUpperCase(),
        name: u.name,
        email: u.email,
        username: u.username || u.email.split('@')[0],
        role: u.role,
        status: u.accountStatus || u.status || 'Aktif',
        bidang: u.bidang || 'Distribusi',
        allowedMenus: parseAllowedMenus(u.allowedMenus),
      })))
    }).catch(() => window.alert('Daftar pengguna gagal dimuat dari database.'))
  }, [loginRole])

  function getDefaultMenusForRole(uRole: string): Tab[] {
    const isAdm = String(uRole || '').toLowerCase().includes('admin')
    return ALL_MENU_OPTIONS
      .filter(m => isAdm || (m.id !== 'progress_konfirmasi_kbli' && m.id !== 'aktivasi_akun'))
      .map(m => m.id)
  }

  function openAccessModal(u: UserObj) {
    setMenu(null)
    setAccessModalUser(u)
    setAccessDraft(u.allowedMenus !== null ? [...u.allowedMenus] : getDefaultMenusForRole(u.role))
  }

  async function saveMenuAccess(resetToDefault = false) {
    if (!accessModalUser) return
    setAccessSaving(true)
    try {
      const payloadMenus = resetToDefault ? null : accessDraft
      const res = await fetch('/api/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: accessModalUser.id,
          allowedMenus: payloadMenus,
          loginRole,
        }),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok) {
        window.alert(json?.error || 'Gagal menyimpan hak akses menu.')
        return
      }
      setUsers(prev =>
        prev.map(u => (u.id === accessModalUser.id ? { ...u, allowedMenus: payloadMenus } : u))
      )
      setAccessModalUser(null)
    } catch (err) {
      console.error('Failed to save menu access:', err)
      window.alert('Terjadi kesalahan saat menyimpan hak akses menu.')
    } finally {
      setAccessSaving(false)
    }
  }

  const visible = users.filter(u => (role === 'Semua peran' || u.role === role) && `${u.name} ${u.email} ${u.username || ''} ${u.initials}`.toLowerCase().includes(query.toLowerCase()))
  function openForm(index?: number) {
    if (index === undefined) {
      setEditing(null);
      setForm({ name: '', email: '', username: '', password: '', bidang: 'Distribusi', role: 'Petugas Lapangan', status: 'Aktif' })
    } else {
      setEditing(index);
      const u = users[index];
      setForm({
        name: u.name,
        email: u.email,
        username: u.username || '',
        password: '',
        role: u.role,
        status: u.status,
        bidang: u.bidang || 'Distribusi'
      })
    }
    setMenu(null);
    setModal(true)
  }
  async function save() {
    if (!form.name.trim() || !form.email.trim() || (editing === null && !form.password.trim())) return;
    const finalUsername = form.username.trim() || form.email.split('@')[0];
    const payload = { ...form, username: finalUsername };
    if (editing === null) {
      if (form.password.length < 8) { window.alert('Password minimal 8 karakter.'); return }
      const response = await fetch('/api/users/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        window.alert(result?.error || 'Pengguna gagal disimpan ke database.');
        return;
      }
      const created = await response.json();
      const initials = form.name.split(' ').map(v => v[0]).join('').slice(0, 2).toUpperCase();
      setUsers(current => [...current, { id: created.user?.id || created.id, initials, name: form.name, email: form.email, username: finalUsername, role: form.role, status: form.status, bidang: form.bidang, allowedMenus: null }])
    } else {
      // Add your update logic here if editing API is implemented
    }
    setModal(false)
  }
  function toggle(index: number) {
    setUsers(users.map((u, i) => i === index ? { ...u, status: u.status === 'Aktif' ? 'Nonaktif' : 'Aktif' } : u));
    setMenu(null)
  }
  async function remove(index: number) {
    const response = await fetch('/api/users', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: users[index].id }) });
    if (!response.ok) { const result = await response.json().catch(() => null); window.alert(result?.error || 'Pengguna gagal dihapus.'); return }
    setUsers(users.filter((_, i) => i !== index));
    setMenu(null)
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow blue">ADMINISTRASI</p>
          <h1>Manajemen Pengguna</h1>
          <p className="muted">Kelola akses, peran, dan pembagian tugas pengguna.</p>
        </div>
        <button className="primary" onClick={() => openForm()}><Plus /> Tambah Pengguna</button>
      </div>
      <section className="panel table-panel">
        <div className="table-toolbar">
          <div className="search-box">
            <Search />
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari nama, username, atau email..." />
          </div>
          <select value={role} onChange={e => setRole(e.target.value)}>
            <option>Semua peran</option>
            <option>Administrator</option>
            <option>Petugas Kualitas</option>
            <option>Reviewer</option>
          </select>
        </div>
        <div className="users-list">
          {visible.map((x) => (
            <div className="user-row" key={x.email}>
              <div className="avatar">{x.initials}</div>
              <div className="user-main">
                <strong>{x.name}</strong>
                <span>{x.email}{x.username ? ` • @${x.username}` : ''}</span>
              </div>
              <span className="role">{x.role}</span>
              <button
                type="button"
                className="outline"
                onClick={() => openAccessModal(x)}
                style={{ fontSize: 12, padding: '5px 10px', display: 'flex', alignItems: 'center', gap: 6 }}
                title="Atur menu yang dapat diakses oleh pengguna ini"
              >
                <ShieldCheck style={{ width: 14, height: 14 }} />
                {x.allowedMenus !== null ? `Akses (${x.allowedMenus.length} menu)` : 'Hak Akses Menu'}
              </button>
              <span className={x.status === 'Aktif' ? 'badge done' : 'badge inactive'}>{x.status}</span>
              <div className="user-actions">
                <button className="more" aria-label={`Aksi ${x.name}`} onClick={() => setMenu(menu === users.indexOf(x) ? null : users.indexOf(x))}>
                  <MoreHorizontal />
                </button>
                {menu === users.indexOf(x) && (
                  <div className="user-menu">
                    <button onClick={() => openAccessModal(x)}><ShieldCheck /> Atur Hak Akses Menu</button>
                    <button onClick={() => openForm(users.indexOf(x))}><Pencil /> Edit pengguna</button>
                    <button onClick={() => toggle(users.indexOf(x))}>{x.status === 'Aktif' ? <UserRoundX /> : <UserRoundCheck />} {x.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'}</button>
                    <button className="danger" onClick={() => remove(users.indexOf(x))}><Trash2 /> Hapus pengguna</button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        {visible.length === 0 && <p className="empty-users">Pengguna tidak ditemukan.</p>}
        <div className="table-footer">
          <span>Menampilkan {visible.length} dari {users.length} pengguna</span>
          <span className="muted">Perubahan tersimpan ke daftar pengguna</span>
        </div>
      </section>
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(false)}>
          <div className="user-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <p className="eyebrow blue">AKUN PENGGUNA</p>
                <h2>{editing === null ? 'Tambah Pengguna' : 'Edit Pengguna'}</h2>
              </div>
              <button className="close-modal" onClick={() => setModal(false)}><X /></button>
            </div>
            <label>Nama lengkap<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Contoh: Dwi Santoso" /></label>
            <label>Username<input value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} placeholder="Contoh: dwisantoso" /></label>
            <label>Email<input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="nama@bps.go.id" /></label>
            <label>Bidang
              <select value={form.bidang} onChange={e => setForm({ ...form, bidang: e.target.value })}>
                <option>Distribusi</option>
                <option>Produksi</option>
                <option>Sosial</option>
                <option>Nerwilis</option>
                <option>PLS</option>
                <option>Umum</option>
              </select>
            </label>
            <label>Password<input value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="Minimal 8 karakter" type="password" minLength={8} required={editing === null} /></label>
            <div className="form-grid">
              <label>Peran
                <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                  <option>Administrator</option>
                  <option>Petugas Kualitas</option>
                  <option>Reviewer</option>
                </select>
              </label>
              <label>Status
                <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                  <option>Aktif</option>
                  <option>Nonaktif</option>
                </select>
              </label>
            </div>
            <div className="modal-actions">
              <button className="outline" onClick={() => setModal(false)}>Batal</button>
              <button className="primary" onClick={save}>Simpan Pengguna</button>
            </div>
          </div>
        </div>
      )}
      {accessModalUser && (
        <div className="modal-backdrop" onClick={() => !accessSaving && setAccessModalUser(null)}>
          <div className="user-modal" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <p className="eyebrow blue">HAK AKSES MENU</p>
                <h2>{accessModalUser.name}</h2>
                <p className="muted" style={{ margin: '2px 0 0', fontSize: 12 }}>
                  @{accessModalUser.username || '-'} • {accessModalUser.role}
                </p>
              </div>
              <button className="close-modal" disabled={accessSaving} onClick={() => setAccessModalUser(null)}>
                <X />
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <button
                type="button"
                className="outline"
                style={{ fontSize: 12, padding: '5px 10px' }}
                onClick={() => setAccessDraft(ALL_MENU_OPTIONS.map(m => m.id))}
              >
                Pilih Semua
              </button>
              <button
                type="button"
                className="outline"
                style={{ fontSize: 12, padding: '5px 10px' }}
                onClick={() => setAccessDraft(getDefaultMenusForRole('Petugas Lapangan'))}
              >
                Standar Petugas
              </button>
              <button
                type="button"
                className="outline"
                style={{ fontSize: 12, padding: '5px 10px' }}
                onClick={() => setAccessDraft([])}
              >
                Hapus Semua
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8, maxHeight: 320, overflowY: 'auto', padding: '4px 2px' }}>
              {ALL_MENU_OPTIONS.map(opt => {
                const checked = accessDraft.includes(opt.id)
                return (
                  <label
                    key={opt.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '9px 12px',
                      borderRadius: 8,
                      border: checked ? '1px solid #38bdf8' : '1px solid #e2e8f0',
                      background: checked ? '#f0f9ff' : '#ffffff',
                      cursor: 'pointer',
                      fontSize: 13,
                      fontWeight: checked ? 700 : 500,
                      color: '#0f172a',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setAccessDraft(prev =>
                          prev.includes(opt.id) ? prev.filter(id => id !== opt.id) : [...prev, opt.id]
                        )
                      }
                      style={{ width: 16, height: 16, accentColor: '#0284c7' }}
                    />
                    <span>{opt.label}</span>
                  </label>
                )
              })}
            </div>

            <div className="modal-actions" style={{ marginTop: 16, justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="outline"
                disabled={accessSaving}
                onClick={() => saveMenuAccess(true)}
                title="Kembalikan hak akses ke pengaturan default peran"
              >
                Reset Default
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="outline" disabled={accessSaving} onClick={() => setAccessModalUser(null)}>
                  Batal
                </button>
                <button type="button" className="primary" disabled={accessSaving} onClick={() => saveMenuAccess(false)}>
                  {accessSaving ? 'Menyimpan...' : `Simpan (${accessDraft.length} menu)`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}


type KonfirmasiKbliRecord = {
  id: number
  assignmentId: string
  index1: string
  namaUsaha: string
  namaKomersial: string
  kodeProvinsi: string
  kodeKabKota: string
  kategoriAsal: string
  kbliIsianPetugas: string
  judulKbliAsal: string
  jenisError: string
  keteranganError: string
  kegiatanUtama: string
  produk: string
  saran1Genai: string
  judulSaran1Genai: string
  saran2Genai: string
  saran3Genai: string
  flagGenai: string
  statusVerifikasi: string
  kodeKbliMenurutKabKota: string
  userName: string
  isConfirmed: boolean
  pilihanKonfirmasi: string
}

function KonfirmasiKbliPage({ currentUser }: { currentUser: any }) {
  const [items, setItems] = useState<KonfirmasiKbliRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('Semua')
  const [userNameFilter, setUserNameFilter] = useState('Semua')
  const [userNames, setUserNames] = useState<string[]>([])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [total, setTotal] = useState(0)
  const [totalAll, setTotalAll] = useState(0)
  const [sudahCount, setSudahCount] = useState(0)
  const [belumCount, setBelumCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [savingId, setSavingId] = useState<number | null>(null)
  const [openOtherId, setOpenOtherId] = useState<number | null>(null)
  const [otherInputs, setOtherInputs] = useState<Record<number, string>>({})
  const [toast, setToast] = useState<string>('')
  const [importOpen, setImportOpen] = useState(false)
  const [importRows, setImportRows] = useState<Record<string, string>[]>([])
  const [importFileName, setImportFileName] = useState('')
  const [importHeaders, setImportHeaders] = useState<string[]>([])
  const [importLoading, setImportLoading] = useState(false)
  const [importProgress, setImportProgress] = useState<{ done: number; total: number } | null>(null)
  const [importError, setImportError] = useState('')
  const [colMenuOpen, setColMenuOpen] = useState(false)

  const allColumns = useMemo(() => [
    { id: 'assignmentId', label: 'assignment_id' },
    { id: 'codeIdentity', label: 'code_identity' },
    { id: 'kec', label: 'KEC' },
    { id: 'desa', label: 'DESA' },
    { id: 'kategori', label: 'kategori' },
    { id: 'kbliAkhir', label: 'kbli_akhir' },
    { id: 'namaUsaha', label: 'nama_usaha' },
    { id: 'skalaUsaha', label: 'skala_usaha' },
    { id: 'tahunOperasi', label: 'tahun_operasi' },
    { id: 'tkLaki', label: 'tk_laki' },
    { id: 'tkPr', label: 'tk_pr' },
    { id: 'totalTkJkn', label: 'total_tk_jkn' },
    { id: 'tkLakiKonfirm', label: 'tk_laki_konfirm' },
    { id: 'tkPrKonfirm', label: 'tk_pr_konfirm' },
    { id: 'totalTkKonfirm', label: 'total_tk_konfirm' },
    { id: 'tkDibayar', label: 'tk_dibayar' },
    { id: 'tkTdkDibayar', label: 'tk_tdk_dibayar' },
    { id: 'pendapatan', label: 'pendapatan' },
    { id: 'gaji', label: 'gaji' },
    { id: 'kegUtama', label: 'keg_utama' },
    { id: 'biayaProduksi', label: 'biaya_produksi' },
    { id: 'biayaPembelian', label: 'biaya_pembelian' },
    { id: 'operasional', label: 'operasional' },
    { id: 'nonOperasional', label: 'non_operasional' },
    { id: 'totalPengeluaran', label: 'total_pengeluaran' },
    { id: 'keterangan', label: 'keterangan' },
    { id: 'catatan', label: 'catatan' },
    { id: 'username', label: 'username' },
  ], [])

  const [visibleCols, setVisibleCols] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {}
    allColumns.forEach(c => { initial[c.id] = true })
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('check_tenaga_kerja_visible_cols')
        if (saved) {
          const parsed = JSON.parse(saved)
          if (parsed && typeof parsed === 'object') {
            return { ...initial, ...parsed }
          }
        }
      } catch {}
    }
    return initial
  })

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('check_tenaga_kerja_visible_cols', JSON.stringify(visibleCols))
      } catch {}
    }
  }, [visibleCols])

  useEffect(() => {
    if (!colMenuOpen) return
    const close = () => setColMenuOpen(false)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [colMenuOpen])

  const isColVisible = (id: string) => visibleCols[id] !== false
  const visibleCount = allColumns.filter(c => isColVisible(c.id)).length

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const isAdmin = String(currentUser?.role || '').toLowerCase().includes('admin')
  const loginUser = String(currentUser?.username || '')
  const loginName = String(currentUser?.name || '')
  const loginRole = String(currentUser?.role || '')

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true)
    try {
      const statusParam = statusFilter === 'Semua' ? '' : statusFilter
      const userParam = userNameFilter === 'Semua' ? '' : userNameFilter
      const url = `/api/konfirmasi-kbli?page=${page}&pageSize=${pageSize}&query=${encodeURIComponent(debouncedQuery)}&status=${encodeURIComponent(statusParam)}&userName=${encodeURIComponent(userParam)}&loginUser=${encodeURIComponent(loginUser)}&loginName=${encodeURIComponent(loginName)}&loginRole=${encodeURIComponent(loginRole)}&_t=${Date.now()}`
      const res = await fetch(url, { cache: 'no-store' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      const rows: KonfirmasiKbliRecord[] = Array.isArray(json.data) ? json.data : []
      setItems(rows)
      setTotal(typeof json.total === 'number' ? json.total : rows.length)
      setTotalAll(typeof json.totalAll === 'number' ? json.totalAll : rows.length)
      setSudahCount(typeof json.sudahCount === 'number' ? json.sudahCount : 0)
      setBelumCount(typeof json.belumCount === 'number' ? json.belumCount : 0)
      setTotalPages(typeof json.totalPages === 'number' ? json.totalPages : 1)
      if (Array.isArray(json.userNames)) {
        setUserNames(json.userNames)
      }
    } catch (err) {
      console.error('Failed to load konfirmasi_kbli:', err)
    } finally {
      if (showSpinner) setLoading(false)
    }
  }, [page, pageSize, debouncedQuery, statusFilter, userNameFilter, loginUser, loginName, loginRole])

  useEffect(() => {
    loadData(true)
  }, [loadData])

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(prev => (prev === msg ? '' : prev)), 2800)
  }

  async function submitChoice(
    item: KonfirmasiKbliRecord,
    choice: 'saran_1' | 'saran_2' | 'saran_3' | 'lainnya',
    kbliValue: string
  ) {
    const cleanVal = kbliValue.trim()
    if (!cleanVal) {
      window.alert(
        choice === 'lainnya'
          ? 'Silakan isi kode KBLI (format teks) terlebih dahulu.'
          : 'Kode saran KBLI tidak tersedia pada baris ini.'
      )
      return
    }

    setSavingId(item.id)
    try {
      const confirmedBy = currentUser?.name || currentUser?.username || 'Petugas'
      const res = await fetch('/api/konfirmasi-kbli', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: item.id,
          assignmentId: item.assignmentId,
          choice,
          kbliValue: cleanVal,
          confirmedBy,
        }),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok) {
        window.alert(json?.error || 'Gagal menyimpan konfirmasi KBLI.')
        return
      }
      if (json?.item) {
        setItems(prev => prev.map(r => (r.id === item.id ? json.item : r)))
        if (!item.isConfirmed) {
          setSudahCount(c => c + 1)
          setBelumCount(c => Math.max(0, c - 1))
        }
      }
      if (choice === 'lainnya') {
        setOpenOtherId(null)
      }
      showToast(`Konfirmasi KBLI ${item.namaUsaha} tersimpan (${cleanVal})`)
    } catch (err) {
      console.error('Failed to save konfirmasi_kbli:', err)
      window.alert('Terjadi kesalahan saat menyimpan konfirmasi KBLI.')
    } finally {
      setSavingId(null)
    }
  }

  function downloadKonfirmasiTemplate() {
    const headers = [
      'assignment_id',
      'index1',
      'nama_usaha',
      'nama_komersial',
      'kode_provinsi',
      'kode_kab_kota',
      'kategori_asal',
      'kbli_isian_petugas',
      'judul_kbli_asal',
      'jenis_error',
      'keterangan_error',
      'kegiatan_utama',
      'produk',
      'saran_1_genai',
      'judul_saran_1_genai',
      'saran_2_genai',
      'saran_3_genai',
      'flag_genai',
      'status_verifikasi',
      'kode_kbli_menurut_kab_kota',
      'user_name',
    ]
    const sample = [
      'TBN-00130',
      'IDX-010',
      'Toko Makmur',
      'Makmur Jaya',
      '35',
      '23',
      'G',
      '47111',
      'Perdagangan Eceran Minimarket',
      'Ketidaksesuaian KBLI',
      'Warung kelontong tradisional',
      'Menjual sembako dan kebutuhan harian',
      'Beras, minyak goreng, gula',
      '47112',
      'Perdagangan Eceran Bukan Minimarket',
      '47219',
      '47249',
      'PERLU_KONFIRMASI',
      'Belum Diverifikasi',
      '',
      'Dwi Santoso',
    ]
    const csvContent = `${headers.join(',')}\n${sample.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')}\n`
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'template_import_konfirmasi_kbli.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleCsvFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setImportError('')
    const file = e.target.files?.[0]
    if (!file) return
    setImportFileName(file.name)
    const reader = new FileReader()
    reader.onload = ev => {
      try {
        const text = String(ev.target?.result || '')
        const parsed = parseCsv(text)
        if (!parsed.rows || parsed.rows.length === 0) {
          setImportError('File CSV kosong atau tidak memiliki baris data yang valid.')
          setImportRows([])
          setImportHeaders([])
          return
        }
        setImportRows(parsed.rows)
        setImportHeaders(parsed.headers)
      } catch (err) {
        console.error('CSV parse error:', err)
        setImportError('Gagal membaca file CSV. Pastikan format file valid.')
      }
    }
    reader.readAsText(file)
  }

  async function executeCsvImport() {
    if (importRows.length === 0) return
    setImportLoading(true)
    setImportError('')
    const totalRows = importRows.length
    setImportProgress({ done: 0, total: totalRows })

    const batchSize = 250
    let totalImported = 0
    let totalCreated = 0
    let totalUpdated = 0

    try {
      const confirmedBy = currentUser?.name || currentUser?.username || 'Petugas'
      for (let i = 0; i < totalRows; i += batchSize) {
        const chunk = importRows.slice(i, i + batchSize)
        const res = await fetch('/api/konfirmasi-kbli', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'import',
            rows: chunk,
            confirmedBy,
          }),
        })
        const json = await res.json().catch(() => null)
        if (!res.ok) {
          throw new Error(json?.error || `Gagal import batch ${Math.floor(i / batchSize) + 1}`)
        }
        totalImported += json?.importedCount || 0
        totalCreated += json?.createdCount || 0
        totalUpdated += json?.updatedCount || 0
        setImportProgress({ done: Math.min(i + chunk.length, totalRows), total: totalRows })
      }

      setImportOpen(false)
      setImportRows([])
      setImportFileName('')
      setImportHeaders([])
      await loadData(true)
      showToast(`Import berhasil: ${totalImported} data (${totalCreated} baru, ${totalUpdated} diperbarui)`)
    } catch (err: any) {
      setImportError(err?.message || 'Terjadi kesalahan saat mengimpor CSV.')
    } finally {
      setImportLoading(false)
      setImportProgress(null)
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow blue">VERIFIKASI KBLI</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1>Konfirmasi KBLI</h1>
            <span
              style={{
                background: isAdmin ? '#f0fdf4' : '#eff6ff',
                color: isAdmin ? '#166534' : '#1d4ed8',
                border: isAdmin ? '1px solid #bbf7d0' : '1px solid #bfdbfe',
                fontSize: 12,
                fontWeight: 700,
                padding: '3px 10px',
                borderRadius: 999,
              }}
            >
              {isAdmin ? 'Admin: Semua Data' : `Filter User: ${loginUser || loginName || '-'}`}
            </span>
          </div>
          <p className="muted">Daftar konfirmasi KBLI dari tabel database konfirmasi_kbli. Pilih Saran 1, Saran 2, Saran 3, atau isi kode KBLI lainnya.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {isAdmin && (
            <>
              <button className="outline" onClick={downloadKonfirmasiTemplate}>
                <Download style={{ width: 15, height: 15 }} /> Template CSV
              </button>
              <button
                className="primary"
                onClick={() => {
                  setImportError('')
                  setImportRows([])
                  setImportFileName('')
                  setImportHeaders([])
                  setImportOpen(true)
                }}
              >
                <Upload style={{ width: 15, height: 15 }} /> Import CSV
              </button>
            </>
          )}
          <button className="outline" onClick={() => loadData(true)} disabled={loading}>
            <RotateCw className={loading ? 'spin' : ''} style={{ width: 15, height: 15 }} /> Muat Ulang
          </button>
        </div>
      </div>

      {toast && (
        <div
          style={{
            marginBottom: 14,
            padding: '10px 14px',
            borderRadius: 10,
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#065f46',
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <CheckCircle2 style={{ width: 16, height: 16 }} />
          {toast}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, marginBottom: 16 }}>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Total Daftar</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{totalAll}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>Sudah Diverifikasi</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#059669', marginTop: 4 }}>{sudahCount}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#d97706', fontWeight: 600 }}>Belum Diverifikasi</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#d97706', marginTop: 4 }}>{belumCount}</div>
        </div>
      </div>

      <section className="panel table-panel">
        <div className="table-toolbar" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div className="search-box" style={{ flex: '1 1 260px' }}>
            <Search />
            <input
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              placeholder="Cari nama usaha, assignment ID, kegiatan, produk, error, atau saran KBLI..."
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="Semua">Semua Status</option>
            <option value="Belum Diverifikasi">Belum Diverifikasi</option>
            <option value="Sudah Diverifikasi">Sudah Diverifikasi</option>
          </select>
          {(isAdmin || userNames.length > 0) && (
            <select
              value={userNameFilter}
              onChange={e => {
                setUserNameFilter(e.target.value)
                setPage(1)
              }}
            >
              <option value="Semua">Semua User</option>
              {userNames.map(uname => (
                <option key={uname} value={uname}>{uname}</option>
              ))}
            </select>
          )}
          <select
            value={pageSize}
            onChange={e => {
              setPageSize(Number(e.target.value))
              setPage(1)
            }}
          >
            <option value={10}>10 / halaman</option>
            <option value={20}>20 / halaman</option>
            <option value={50}>50 / halaman</option>
            <option value={100}>100 / halaman</option>
          </select>
        </div>

        {loading ? (
          <div style={{ padding: 36, textAlign: 'center', color: '#64748b', fontSize: 14 }}>
            Memuat daftar konfirmasi KBLI...
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: 36, textAlign: 'center', color: '#64748b', fontSize: 14 }}>
            Tidak ada data pada tabel <code>konfirmasi_kbli</code> yang sesuai filter.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '12px 16px' }}>
            {items.map((item, idx) => {
              const isConfirmed = item.isConfirmed
              const isOtherOpen = openOtherId === item.id || (item.pilihanKonfirmasi === 'lainnya' && openOtherId === null)
              const otherText = otherInputs[item.id] ?? (item.pilihanKonfirmasi === 'lainnya' ? item.kodeKbliMenurutKabKota : '')
              const isSaving = savingId === item.id
              const rowNo = (page - 1) * pageSize + idx + 1

              const choiceButtons: Array<{
                key: 'saran_1' | 'saran_2' | 'saran_3'
                label: string
                code: string
                desc?: string
              }> = [
                  { key: 'saran_1', label: 'Saran 1', code: item.saran1Genai, desc: item.judulSaran1Genai },
                  { key: 'saran_2', label: 'Saran 2', code: item.saran2Genai },
                  { key: 'saran_3', label: 'Saran 3', code: item.saran3Genai },
                ]

              return (
                <div
                  key={`${item.id}-${item.assignmentId}`}
                  style={{
                    border: isConfirmed ? '1px solid #a7f3d0' : '1px solid #e2e8f0',
                    background: isConfirmed ? '#f8fffc' : '#ffffff',
                    borderRadius: 12,
                    padding: '14px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, flex: '1 1 360px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>#{rowNo}</span>
                        <strong style={{ fontSize: 15, color: '#0f172a' }}>{item.namaUsaha}</strong>
                        {item.namaKomersial && item.namaKomersial !== item.namaUsaha && (
                          <span style={{ fontSize: 12, color: '#475569' }}>({item.namaKomersial})</span>
                        )}
                        <span style={{ fontSize: 12, color: '#475569', background: '#f1f5f9', padding: '2px 8px', borderRadius: 6, fontFamily: 'monospace' }}>
                          {item.assignmentId}
                        </span>
                        {item.kbliIsianPetugas && (
                          <span style={{ fontSize: 12, color: '#1d4ed8', background: '#eff6ff', padding: '2px 8px', borderRadius: 6, fontWeight: 600 }}>
                            KBLI Petugas: {item.kbliIsianPetugas}{item.kategoriAsal ? ` (${item.kategoriAsal})` : ''}
                          </span>
                        )}
                        {item.flagGenai && (
                          <span style={{ fontSize: 11, color: '#7c3aed', background: '#f5f3ff', padding: '2px 8px', borderRadius: 6, fontWeight: 600 }}>
                            {item.flagGenai}
                          </span>
                        )}
                      </div>

                      {item.judulKbliAsal && (
                        <div style={{ fontSize: 12, color: '#475569' }}>
                          <span style={{ fontWeight: 600 }}>Judul KBLI Asal: </span>{item.judulKbliAsal}
                        </div>
                      )}

                      <div style={{ fontSize: 13, color: '#334155', lineHeight: 1.45 }}>
                        <span style={{ color: '#64748b', fontWeight: 600 }}>Kegiatan Utama: </span>
                        {item.kegiatanUtama}
                        {item.produk && (
                          <span> • <span style={{ color: '#64748b', fontWeight: 600 }}>Produk: </span>{item.produk}</span>
                        )}
                      </div>

                      {(item.jenisError || item.keteranganError) && (
                        <div style={{ fontSize: 12, color: '#b45309', background: '#fffbeb', border: '1px solid #fde68a', padding: '6px 10px', borderRadius: 8 }}>
                          {item.jenisError && <strong>{item.jenisError}: </strong>}
                          {item.keteranganError}
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: 11, color: '#64748b' }}>
                        {item.userName && <span>User: <strong>{item.userName}</strong></span>}
                        {(item.kodeProvinsi || item.kodeKabKota) && (
                          <span>Wilayah: <strong>{item.kodeProvinsi}{item.kodeKabKota}</strong></span>
                        )}
                        {item.index1 && <span>Index1: <strong>{item.index1}</strong></span>}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                      <span className={isConfirmed ? 'badge done' : 'badge pending'}>
                        {item.statusVerifikasi}
                      </span>
                      {item.kodeKbliMenurutKabKota && (
                        <span style={{ fontSize: 12, color: '#065f46', fontWeight: 700, textAlign: 'right' }}>
                          KBLI Kab/Kota: {item.kodeKbliMenurutKabKota}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 4 Tombol Konfirmasi: Saran 1, Saran 2, Saran 3, Lainnya */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
                    {choiceButtons.map(btn => {
                      const active = item.pilihanKonfirmasi === btn.key
                      const hasVal = Boolean(btn.code)
                      return (
                        <button
                          key={btn.key}
                          type="button"
                          disabled={isSaving || !hasVal}
                          onClick={() => submitChoice(item, btn.key, btn.code)}
                          style={{
                            textAlign: 'left',
                            padding: '10px 12px',
                            borderRadius: 9,
                            border: active ? '2px solid #0284c7' : '1px solid #cbd5e1',
                            background: active ? '#e0f2fe' : '#f8fafc',
                            color: '#0f172a',
                            cursor: isSaving || !hasVal ? 'not-allowed' : 'pointer',
                            opacity: hasVal ? 1 : 0.65,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 3,
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                            <span style={{ fontSize: 12, fontWeight: 700, color: active ? '#0369a1' : '#334155' }}>
                              {btn.label}
                            </span>
                            {active && <CheckCircle2 style={{ width: 15, height: 15, color: '#0284c7' }} />}
                          </div>
                          <span style={{ fontSize: 14, fontWeight: 700, color: hasVal ? '#0f172a' : '#94a3b8', fontFamily: 'monospace' }}>
                            {hasVal ? btn.code : '-'}
                          </span>
                          {btn.desc && (
                            <span style={{ fontSize: 11, color: '#475569', lineHeight: 1.35, wordBreak: 'break-word' }}>
                              {btn.desc}
                            </span>
                          )}
                        </button>
                      )
                    })}

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => {
                        setOpenOtherId(prev => (prev === item.id ? null : item.id))
                        setOtherInputs(prev => ({
                          ...prev,
                          [item.id]: prev[item.id] ?? (item.pilihanKonfirmasi === 'lainnya' ? item.kodeKbliMenurutKabKota : ''),
                        }))
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '10px 12px',
                        borderRadius: 9,
                        border: item.pilihanKonfirmasi === 'lainnya' || isOtherOpen ? '2px solid #0284c7' : '1px solid #cbd5e1',
                        background: item.pilihanKonfirmasi === 'lainnya' ? '#e0f2fe' : '#f8fafc',
                        color: '#0f172a',
                        cursor: isSaving ? 'wait' : 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 3,
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: item.pilihanKonfirmasi === 'lainnya' ? '#0369a1' : '#334155' }}>
                          Lainnya
                        </span>
                        {item.pilihanKonfirmasi === 'lainnya' && <CheckCircle2 style={{ width: 15, height: 15, color: '#0284c7' }} />}
                      </div>
                      <span style={{ fontSize: 12, color: '#475569', lineHeight: 1.35 }}>
                        Isi kode KBLI (format teks)
                      </span>
                    </button>
                  </div>

                  {isOtherOpen && (
                    <form
                      onSubmit={e => {
                        e.preventDefault()
                        submitChoice(item, 'lainnya', otherText)
                      }}
                      style={{
                        display: 'flex',
                        gap: 8,
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        padding: '10px 12px',
                        borderRadius: 8,
                        background: '#f1f5f9',
                        border: '1px solid #cbd5e1',
                      }}
                    >
                      <input
                        type="text"
                        maxLength={20}
                        value={otherText}
                        onChange={e => setOtherInputs(prev => ({ ...prev, [item.id]: e.target.value }))}
                        placeholder="Isi kode KBLI (format teks), contoh: 47112"
                        style={{
                          flex: '1 1 240px',
                          padding: '8px 10px',
                          borderRadius: 6,
                          border: '1px solid #cbd5e1',
                          background: '#fff',
                          fontSize: 13,
                        }}
                      />
                      <button type="submit" className="primary" disabled={isSaving}>
                        {isSaving ? 'Menyimpan...' : 'Simpan Kode KBLI'}
                      </button>
                    </form>
                  )}
                </div>
              )
            })}
          </div>
        )}

        <div className="table-footer" style={{ flexWrap: 'wrap', gap: 10 }}>
          <span>
            Menampilkan {items.length} dari {total} data (Halaman {page} dari {totalPages})
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="outline"
              disabled={page <= 1 || loading}
              onClick={() => setPage(p => Math.max(1, p - 1))}
            >
              Sebelumnya
            </button>
            <button
              className="outline"
              disabled={page >= totalPages || loading}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            >
              Berikutnya
            </button>
          </div>
        </div>
      </section>

      {importOpen && (
        <div className="modal-backdrop" onClick={() => !importLoading && setImportOpen(false)}>
          <div className="user-modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <p className="eyebrow blue">IMPORT DATA CSV</p>
                <h2>Import ke Tabel konfirmasi_kbli</h2>
              </div>
              <button className="close-modal" disabled={importLoading} onClick={() => setImportOpen(false)}>
                <X />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                Unggah file CSV (pemisah koma <code>,</code> atau titik koma <code>;</code>). Jika <code>assignment_id</code> sudah ada di database, data akan diperbarui; jika belum, data akan ditambahkan.
              </p>

              <input
                type="file"
                accept=".csv,text/csv"
                disabled={importLoading}
                onChange={handleCsvFileChange}
                style={{
                  padding: 10,
                  border: '1px dashed #94a3b8',
                  borderRadius: 8,
                  background: '#f8fafc',
                  fontSize: 13,
                }}
              />

              {importError && (
                <div style={{ padding: '10px 12px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 13 }}>
                  {importError}
                </div>
              )}

              {importRows.length > 0 && (
                <div style={{ padding: '12px', borderRadius: 8, background: '#f0f9ff', border: '1px solid #bae6fd', fontSize: 13, color: '#0c4a6e' }}>
                  <div><strong>File:</strong> {importFileName}</div>
                  <div><strong>Jumlah baris siap impor:</strong> {importRows.length} baris</div>
                  <div style={{ marginTop: 4, fontSize: 12, color: '#0369a1' }}>
                    <strong>Kolom terdeteksi ({importHeaders.length}):</strong> {importHeaders.slice(0, 8).join(', ')}{importHeaders.length > 8 ? ', ...' : ''}
                  </div>
                </div>
              )}

              {importProgress && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, color: '#334155' }}>
                    <span>Mengimpor data...</span>
                    <span>{importProgress.done} / {importProgress.total}</span>
                  </div>
                  <div style={{ width: '100%', height: 8, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.round((importProgress.done / Math.max(1, importProgress.total)) * 100)}%`,
                        height: '100%',
                        background: '#0284c7',
                        transition: 'width 0.2s ease',
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="modal-actions" style={{ marginTop: 16 }}>
              <button className="outline" disabled={importLoading} onClick={() => setImportOpen(false)}>
                Batal
              </button>
              <button
                className="primary"
                disabled={importLoading || importRows.length === 0}
                onClick={executeCsvImport}
              >
                {importLoading ? 'Mengimpor...' : `Impor ${importRows.length || ''} Data`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

type VersionLogEntry = {
  version: string
  date: string
  commit: string
  notes: string[]
}

function VersionLogPage() {
  const [loading, setLoading] = useState(true)
  const [currentVersion, setCurrentVersion] = useState('1.01.1')
  const [entries, setEntries] = useState<VersionLogEntry[]>([])
  const [rawText, setRawText] = useState('')
  const [viewMode, setViewMode] = useState<'list' | 'raw'>('list')

  const loadVersionLog = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/version-log?_t=${Date.now()}`, { cache: 'no-store' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      setCurrentVersion(json.currentVersion || '1.01.1')
      setEntries(Array.isArray(json.entries) ? json.entries : [])
      setRawText(json.rawText || '')
    } catch (err) {
      console.error('Failed to load version log:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadVersionLog()
  }, [loadVersionLog])

  function downloadTxt() {
    const blob = new Blob([rawText], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'VERSION_LOG.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow blue">RIWAYAT RILIS</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1>Version Log</h1>
            <span
              style={{
                background: '#e0f2fe',
                color: '#0369a1',
                border: '1px solid #bae6fd',
                fontSize: 13,
                fontWeight: 800,
                padding: '3px 10px',
                borderRadius: 999,
                fontFamily: 'monospace',
              }}
            >
              v{currentVersion}
            </span>
          </div>
          <p className="muted">
            Catatan riwayat versi aplikasi (format <code>1.01.x</code>) yang otomatis bertambah setiap push dan tersimpan di <code>VERSION_LOG.txt</code>.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className={viewMode === 'list' ? 'primary' : 'outline'}
            onClick={() => setViewMode('list')}
          >
            Tampilan Daftar
          </button>
          <button
            className={viewMode === 'raw' ? 'primary' : 'outline'}
            onClick={() => setViewMode('raw')}
          >
            Teks (VERSION_LOG.txt)
          </button>
          <button className="outline" onClick={downloadTxt} disabled={!rawText}>
            <Download style={{ width: 15, height: 15 }} /> Unduh .txt
          </button>
          <button className="outline" onClick={loadVersionLog} disabled={loading}>
            <RotateCw className={loading ? 'spin' : ''} style={{ width: 15, height: 15 }} /> Muat Ulang
          </button>
        </div>
      </div>

      <section className="panel table-panel" style={{ padding: 16 }}>
        {loading ? (
          <div style={{ padding: 32, textAlign: 'center', color: '#64748b', fontSize: 14 }}>
            Memuat riwayat versi...
          </div>
        ) : viewMode === 'raw' ? (
          <pre
            style={{
              margin: 0,
              padding: 16,
              borderRadius: 10,
              background: '#0f172a',
              color: '#e2e8f0',
              fontSize: 13,
              lineHeight: 1.6,
              overflowX: 'auto',
              whiteSpace: 'pre-wrap',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            }}
          >
            {rawText}
          </pre>
        ) : entries.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: '#64748b', fontSize: 14 }}>
            Belum ada catatan versi di <code>VERSION_LOG.txt</code>.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {entries.map((entry, idx) => (
              <div
                key={`${entry.version}-${idx}`}
                style={{
                  border: idx === 0 ? '1px solid #bae6fd' : '1px solid #e2e8f0',
                  background: idx === 0 ? '#f8fcff' : '#ffffff',
                  borderRadius: 12,
                  padding: '14px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        background: idx === 0 ? '#0284c7' : '#e2e8f0',
                        color: idx === 0 ? '#ffffff' : '#0f172a',
                        padding: '3px 10px',
                        borderRadius: 8,
                        fontSize: 13,
                        fontWeight: 800,
                        fontFamily: 'monospace',
                      }}
                    >
                      v{entry.version}
                    </span>
                    {idx === 0 && <span className="badge done">Terbaru</span>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: '#64748b' }}>
                    <span>{entry.date}</span>
                    {entry.commit && entry.commit !== '-' && (
                      <span style={{ background: '#f1f5f9', padding: '2px 7px', borderRadius: 6, fontFamily: 'monospace', color: '#334155' }}>
                        {entry.commit}
                      </span>
                    )}
                  </div>
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, color: '#334155', fontSize: 13, lineHeight: 1.6 }}>
                  {entry.notes.map((note, nIdx) => (
                    <li key={nIdx}>{note}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  )
}

type PegawaiKonfirmasiRow = {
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

function ProgressKonfirmasiKbliPage({ currentUser }: { currentUser: any }) {
  const [rows, setRows] = useState<PegawaiKonfirmasiRow[]>([])
  const [summary, setSummary] = useState({
    totalPegawai: 0,
    totalTarget: 0,
    totalProgress: 0,
    totalSisa: 0,
    totalPersentase: 0,
  })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')

  const loginRole = String(currentUser?.role || '')

  const loadProgress = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(
        `/api/konfirmasi-kbli/progress?loginRole=${encodeURIComponent(loginRole)}&_t=${Date.now()}`,
        { cache: 'no-store' }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok) {
        setError(json?.error || 'Gagal memuat progress konfirmasi KBLI.')
        setRows([])
        return
      }
      setRows(Array.isArray(json?.data) ? json.data : [])
      if (json?.summary) {
        setSummary(json.summary)
      }
    } catch (err) {
      console.error('Failed to load progress konfirmasi kbli:', err)
      setError('Terjadi kesalahan saat memuat progress konfirmasi KBLI.')
    } finally {
      setLoading(false)
    }
  }, [loginRole])

  useEffect(() => {
    loadProgress()
  }, [loadProgress])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(r =>
      [r.fullName, r.userName, r.role, r.bidang].some(v => (v || '').toLowerCase().includes(q))
    )
  }, [rows, search])

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow blue">MONITORING ADMIN</p>
          <h1>Progress Konfirmasi KBLI</h1>
          <p className="muted">Rekapitulasi target, progress, sisa, dan persentase konfirmasi KBLI seluruh pegawai.</p>
        </div>
        <button className="outline" onClick={loadProgress} disabled={loading}>
          <RotateCw className={loading ? 'spin' : ''} style={{ width: 15, height: 15 }} /> Muat Ulang
        </button>
      </div>

      {error && (
        <div style={{ marginBottom: 14, padding: '12px 14px', borderRadius: 10, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 13 }}>
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12, marginBottom: 16 }}>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Total Pegawai</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{summary.totalPegawai}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Total Target</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{summary.totalTarget}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>Total Progress</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#059669', marginTop: 4 }}>{summary.totalProgress}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#d97706', fontWeight: 600 }}>Total Sisa</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#d97706', marginTop: 4 }}>{summary.totalSisa}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#0284c7', fontWeight: 600 }}>Persentase Total</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0284c7', marginTop: 4 }}>{summary.totalPersentase}%</div>
        </div>
      </div>

      <section className="panel table-panel">
        <div className="table-toolbar">
          <div className="search-box" style={{ flex: '1 1 280px' }}>
            <Search />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Cari nama pegawai, username, atau bidang..."
            />
          </div>
        </div>

        <div className="table-scroll" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569', width: 56 }}>No</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569' }}>Pegawai</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569', textAlign: 'right' }}>Target</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569', textAlign: 'right' }}>Progress</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569', textAlign: 'right' }}>Sisa</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569', minWidth: 190 }}>Persentase</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ padding: 32, textAlign: 'center', color: '#64748b' }}>
                    Memuat data progress seluruh pegawai...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: 32, textAlign: 'center', color: '#64748b' }}>
                    Tidak ada data pegawai yang ditemukan.
                  </td>
                </tr>
              ) : (
                filtered.map((row, idx) => {
                  const pctColor =
                    row.persentase >= 100
                      ? '#059669'
                      : row.persentase >= 50
                      ? '#0284c7'
                      : '#d97706'
                  return (
                    <tr key={row.key} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '12px 14px', color: '#64748b', fontWeight: 600 }}>{idx + 1}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{row.fullName}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          @{row.userName}
                          {row.bidang && row.bidang !== '-' ? ` • ${row.bidang}` : ''}
                          {row.role && row.role !== '-' ? ` • ${row.role}` : ''}
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>
                        {row.target}
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: '#059669' }}>
                        {row.progress}
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: row.sisa > 0 ? '#d97706' : '#64748b' }}>
                        {row.sisa}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ flex: 1, height: 8, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${Math.min(100, Math.max(0, row.persentase))}%`,
                                height: '100%',
                                background: pctColor,
                                borderRadius: 999,
                                transition: 'width 0.25s ease',
                              }}
                            />
                          </div>
                          <span style={{ minWidth: 52, textAlign: 'right', fontWeight: 800, color: pctColor }}>
                            {row.persentase}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
            {!loading && filtered.length > 0 && (
              <tfoot>
                <tr style={{ background: '#f8fafc', borderTop: '2px solid #cbd5e1', fontWeight: 800 }}>
                  <td colSpan={2} style={{ padding: '12px 14px', color: '#0f172a' }}>
                    Total ({filtered.length} pegawai)
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', color: '#0f172a' }}>
                    {filtered.reduce((s, r) => s + r.target, 0)}
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', color: '#059669' }}>
                    {filtered.reduce((s, r) => s + r.progress, 0)}
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', color: '#d97706' }}>
                    {filtered.reduce((s, r) => s + r.sisa, 0)}
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', color: '#0284c7' }}>
                    {(() => {
                      const t = filtered.reduce((s, r) => s + r.target, 0)
                      const p = filtered.reduce((s, r) => s + r.progress, 0)
                      return t > 0 ? `${Math.round((p / t) * 1000) / 10}%` : '0%'
                    })()}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>
    </>
  )
}

type ActivationUserRow = {
  id: string
  name: string
  email: string
  username: string
  role: string
  bidang: string
  accountStatus: string
  image: string
  providerId: string
  createdAt: string
}

function AktivasiAkunPage({ currentUser }: { currentUser: any }) {
  const [users, setUsers] = useState<ActivationUserRow[]>([])
  const [counts, setCounts] = useState({ pendingCount: 0, activeCount: 0, rejectedCount: 0 })
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('Semua')
  const [search, setSearch] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)
  const [edits, setEdits] = useState<Record<string, { role: string; bidang: string; username: string }>>({})
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  const loginRole = String(currentUser?.role || '')

  const loadActivations = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(
        `/api/users/activation?loginRole=${encodeURIComponent(loginRole)}&_t=${Date.now()}`,
        { cache: 'no-store' }
      )
      const json = await res.json().catch(() => null)
      if (!res.ok) {
        setError(json?.error || 'Gagal memuat daftar aktivasi akun.')
        return
      }
      const list: ActivationUserRow[] = Array.isArray(json?.data) ? json.data : []
      setUsers(list)
      setCounts({
        pendingCount: json?.pendingCount || 0,
        activeCount: json?.activeCount || 0,
        rejectedCount: json?.rejectedCount || 0,
      })
    } catch (err) {
      console.error('Failed to load activation list:', err)
      setError('Terjadi kesalahan saat memuat daftar aktivasi akun.')
    } finally {
      setLoading(false)
    }
  }, [loginRole])

  useEffect(() => {
    loadActivations()
  }, [loadActivations])

  function getEdit(u: ActivationUserRow) {
    return edits[u.id] || { role: u.role, bidang: u.bidang, username: u.username }
  }

  async function handleAction(u: ActivationUserRow, action: 'approve' | 'reject' | 'deactivate') {
    setSavingId(u.id)
    setError('')
    try {
      const draft = getEdit(u)
      const res = await fetch('/api/users/activation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: u.id,
          action,
          role: draft.role,
          bidang: draft.bidang,
          username: draft.username,
          loginRole,
        }),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok) {
        window.alert(json?.error || 'Gagal memperbarui status aktivasi.')
        return
      }
      setToast(
        action === 'approve'
          ? `Akun ${u.name || u.email} berhasil diaktifkan`
          : action === 'reject'
          ? `Akun ${u.name || u.email} ditolak`
          : `Akun ${u.name || u.email} dinonaktifkan`
      )
      setTimeout(() => setToast(''), 3000)
      await loadActivations()
    } catch (err) {
      console.error('Activation action error:', err)
      window.alert('Terjadi kesalahan saat memproses aktivasi.')
    } finally {
      setSavingId(null)
    }
  }

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return users.filter(u => {
      if (filterStatus !== 'Semua' && u.accountStatus !== filterStatus) return false
      if (!q) return true
      return [u.name, u.email, u.username, u.role, u.bidang, u.providerId].some(v =>
        (v || '').toLowerCase().includes(q)
      )
    })
  }, [users, filterStatus, search])

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow blue">KEAMANAN & AKSES</p>
          <h1>Konfirmasi Aktivasi Akun</h1>
          <p className="muted">Kelola permintaan aktivasi login SSO Google dan status aktif akun pengguna.</p>
        </div>
        <button className="outline" onClick={loadActivations} disabled={loading}>
          <RotateCw className={loading ? 'spin' : ''} style={{ width: 15, height: 15 }} /> Muat Ulang
        </button>
      </div>

      {toast && (
        <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 10, background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
          <CheckCircle2 style={{ width: 16, height: 16 }} /> {toast}
        </div>
      )}

      {error && (
        <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 10, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 13 }}>
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, marginBottom: 16 }}>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#d97706', fontWeight: 600 }}>Menunggu Aktivasi</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#d97706', marginTop: 4 }}>{counts.pendingCount}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>Akun Aktif</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#059669', marginTop: 4 }}>{counts.activeCount}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Ditolak / Nonaktif</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#64748b', marginTop: 4 }}>{counts.rejectedCount}</div>
        </div>
      </div>

      <section className="panel table-panel">
        <div className="table-toolbar" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div className="search-box" style={{ flex: '1 1 260px' }}>
            <Search />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Cari nama, email, username, atau provider..."
            />
          </div>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="Semua">Semua Status</option>
            <option value="Pending">Menunggu Aktivasi (Pending)</option>
            <option value="Aktif">Aktif</option>
            <option value="Ditolak">Ditolak</option>
            <option value="Nonaktif">Nonaktif</option>
          </select>
        </div>

        {loading ? (
          <div style={{ padding: 36, textAlign: 'center', color: '#64748b', fontSize: 14 }}>
            Memuat daftar aktivasi akun...
          </div>
        ) : visible.length === 0 ? (
          <div style={{ padding: 36, textAlign: 'center', color: '#64748b', fontSize: 14 }}>
            Tidak ada akun yang sesuai filter.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '12px 16px' }}>
            {visible.map(u => {
              const draft = getEdit(u)
              const isSaving = savingId === u.id
              const isPending = u.accountStatus === 'Pending'
              const isAktif = u.accountStatus === 'Aktif'
              return (
                <div
                  key={u.id}
                  style={{
                    border: isPending ? '1px solid #fcd34d' : '1px solid #e2e8f0',
                    background: isPending ? '#fffdf5' : '#ffffff',
                    borderRadius: 12,
                    padding: '14px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 15, color: '#0f172a' }}>{u.name || u.email}</strong>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: u.providerId === 'google' ? '#eff6ff' : '#f1f5f9',
                            color: u.providerId === 'google' ? '#1d4ed8' : '#475569',
                          }}
                        >
                          {u.providerId === 'google' ? 'Google SSO' : 'Email / Password'}
                        </span>
                      </div>
                      <div style={{ fontSize: 13, color: '#475569' }}>
                        {u.email} • Terdaftar: {u.createdAt}
                      </div>
                    </div>
                    <span className={isAktif ? 'badge done' : isPending ? 'badge pending' : 'badge inactive'}>
                      {isPending ? 'Menunggu Aktivasi' : u.accountStatus}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                      type="text"
                      value={draft.username}
                      onChange={e => setEdits(prev => ({ ...prev, [u.id]: { ...draft, username: e.target.value } }))}
                      placeholder="Username"
                      style={{ padding: '7px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 13, minWidth: 160 }}
                    />
                    <select
                      value={draft.role}
                      onChange={e => setEdits(prev => ({ ...prev, [u.id]: { ...draft, role: e.target.value } }))}
                      style={{ padding: '7px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 13 }}
                    >
                      <option value="Petugas Lapangan">Petugas Lapangan</option>
                      <option value="Petugas Kualitas">Petugas Kualitas</option>
                      <option value="Reviewer">Reviewer</option>
                      <option value="Administrator">Administrator</option>
                    </select>
                    <select
                      value={draft.bidang}
                      onChange={e => setEdits(prev => ({ ...prev, [u.id]: { ...draft, bidang: e.target.value } }))}
                      style={{ padding: '7px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 13 }}
                    >
                      <option value="Distribusi">Distribusi</option>
                      <option value="Produksi">Produksi</option>
                      <option value="Sosial">Sosial</option>
                      <option value="Nerwilis">Nerwilis</option>
                      <option value="PLS">PLS</option>
                      <option value="Umum">Umum</option>
                    </select>

                    <div style={{ display: 'flex', gap: 8, marginLeft: 'auto', flexWrap: 'wrap' }}>
                      {(!isAktif || isPending) && (
                        <button
                          className="primary"
                          disabled={isSaving}
                          onClick={() => handleAction(u, 'approve')}
                        >
                          <UserRoundCheck style={{ width: 15, height: 15 }} /> {isSaving ? 'Memproses...' : 'Aktifkan'}
                        </button>
                      )}
                      {isPending && (
                        <button
                          className="outline"
                          disabled={isSaving}
                          onClick={() => handleAction(u, 'reject')}
                          style={{ color: '#b91c1c', borderColor: '#fecaca' }}
                        >
                          <UserRoundX style={{ width: 15, height: 15 }} /> Tolak
                        </button>
                      )}
                      {isAktif && u.id !== currentUser?.id && (
                        <button
                          className="outline"
                          disabled={isSaving}
                          onClick={() => handleAction(u, 'deactivate')}
                          style={{ color: '#b91c1c', borderColor: '#fecaca' }}
                        >
                          <UserRoundX style={{ width: 15, height: 15 }} /> Nonaktifkan
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </>
  )
}

type CheckTenagaKerjaRecord = {
  id: number
  assignmentId: string
  codeIdentity: string
  kec: string
  desa: string
  kategori: string
  kbliAkhir: string
  namaUsaha: string
  skalaUsaha: string
  tahunOperasi: string
  tkLaki: number
  tkPr: number
  totalTkJkn: number
  tkLakiKonfirm: number | null
  tkPrKonfirm: number | null
  totalTkKonfirm: number | null
  tkDibayar: number | null
  tkTdkDibayar: number | null
  pendapatan: string
  gaji: string
  kegUtama: string
  biayaProduksi: number
  biayaPembelian: number
  operasional: number
  nonOperasional: number
  totalPengeluaran: number
  keterangan: string
  catatan: string
  username: string
  status: string
  isConfirmed: boolean
  confirmedBy: string
  confirmedAt: string
}

function CheckTenagaKerjaPage({ currentUser }: { currentUser: any }) {
  const [items, setItems] = useState<CheckTenagaKerjaRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [kecFilter, setKecFilter] = useState('Semua')
  const [kategoriFilter, setKategoriFilter] = useState('Semua')
  const [skalaFilter, setSkalaFilter] = useState('Semua')
  const [statusFilter, setStatusFilter] = useState('Semua')
  const [usernameFilter, setUsernameFilter] = useState('Semua')
  const [sortBy, setSortBy] = useState('id')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [kecList, setKecList] = useState<string[]>([])
  const [kategoriList, setKategoriList] = useState<string[]>([])
  const [skalaList, setSkalaList] = useState<string[]>([])
  const [usernameList, setUsernameList] = useState<string[]>([])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [total, setTotal] = useState(0)
  const [totalAll, setTotalAll] = useState(0)
  const [sudahCount, setSudahCount] = useState(0)
  const [belumCount, setBelumCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [drafts, setDrafts] = useState<Record<number, { lk: string; pr: string; tot: string; dibayar: string; tdkDibayar: string; pendapatan: string; gaji: string; kegUtama: string; catatan: string }>>({})
  const [savingId, setSavingId] = useState<number | null>(null)
  const [toast, setToast] = useState('')
  const [importOpen, setImportOpen] = useState(false)
  const [importRows, setImportRows] = useState<Record<string, string>[]>([])
  const [importFileName, setImportFileName] = useState('')
  const [importHeaders, setImportHeaders] = useState<string[]>([])
  const [importLoading, setImportLoading] = useState(false)
  const [importProgress, setImportProgress] = useState<{ done: number; total: number } | null>(null)
  const [importError, setImportError] = useState('')
  const [colMenuOpen, setColMenuOpen] = useState(false)

  const allColumns = useMemo(() => [
    { id: 'assignmentId', label: 'assignment_id' },
    { id: 'codeIdentity', label: 'code_identity' },
    { id: 'kec', label: 'KEC' },
    { id: 'desa', label: 'DESA' },
    { id: 'kategori', label: 'kategori' },
    { id: 'kbliAkhir', label: 'kbli_akhir' },
    { id: 'namaUsaha', label: 'nama_usaha' },
    { id: 'skalaUsaha', label: 'skala_usaha' },
    { id: 'tahunOperasi', label: 'tahun_operasi' },
    { id: 'tkLaki', label: 'tk_laki' },
    { id: 'tkPr', label: 'tk_pr' },
    { id: 'totalTkJkn', label: 'total_tk_jkn' },
    { id: 'tkLakiKonfirm', label: 'tk_laki_konfirm' },
    { id: 'tkPrKonfirm', label: 'tk_pr_konfirm' },
    { id: 'totalTkKonfirm', label: 'total_tk_konfirm' },
    { id: 'tkDibayar', label: 'tk_dibayar' },
    { id: 'tkTdkDibayar', label: 'tk_tdk_dibayar' },
    { id: 'pendapatan', label: 'pendapatan' },
    { id: 'gaji', label: 'gaji' },
    { id: 'kegUtama', label: 'keg_utama' },
    { id: 'biayaProduksi', label: 'biaya_produksi' },
    { id: 'biayaPembelian', label: 'biaya_pembelian' },
    { id: 'operasional', label: 'operasional' },
    { id: 'nonOperasional', label: 'non_operasional' },
    { id: 'totalPengeluaran', label: 'total_pengeluaran' },
    { id: 'keterangan', label: 'keterangan' },
    { id: 'catatan', label: 'catatan' },
    { id: 'username', label: 'username' },
  ], [])

  const [visibleCols, setVisibleCols] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {}
    allColumns.forEach(c => { initial[c.id] = true })
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('check_tenaga_kerja_visible_cols')
        if (saved) {
          const parsed = JSON.parse(saved)
          if (parsed && typeof parsed === 'object') {
            return { ...initial, ...parsed }
          }
        }
      } catch {}
    }
    return initial
  })

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('check_tenaga_kerja_visible_cols', JSON.stringify(visibleCols))
      } catch {}
    }
  }, [visibleCols])

  useEffect(() => {
    if (!colMenuOpen) return
    const close = () => setColMenuOpen(false)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [colMenuOpen])

  const isColVisible = (id: string) => visibleCols[id] !== false
  const visibleCount = allColumns.filter(c => isColVisible(c.id)).length

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const isAdmin = String(currentUser?.role || '').toLowerCase().includes('admin')
  const loginUser = String(currentUser?.username || '')
  const loginName = String(currentUser?.name || '')
  const loginRole = String(currentUser?.role || '')

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true)
    try {
      const url = `/api/check-tenaga-kerja?page=${page}&pageSize=${pageSize}&query=${encodeURIComponent(debouncedQuery)}&kec=${encodeURIComponent(kecFilter === 'Semua' ? '' : kecFilter)}&kategori=${encodeURIComponent(kategoriFilter === 'Semua' ? '' : kategoriFilter)}&skala=${encodeURIComponent(skalaFilter === 'Semua' ? '' : skalaFilter)}&status=${encodeURIComponent(statusFilter === 'Semua' ? '' : statusFilter)}&username=${encodeURIComponent(usernameFilter === 'Semua' ? '' : usernameFilter)}&sortBy=${encodeURIComponent(sortBy)}&sortDir=${encodeURIComponent(sortDir)}&loginUser=${encodeURIComponent(loginUser)}&loginName=${encodeURIComponent(loginName)}&loginRole=${encodeURIComponent(loginRole)}&_t=${Date.now()}`
      const res = await fetch(url, { cache: 'no-store' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      const rows: CheckTenagaKerjaRecord[] = Array.isArray(json.data) ? json.data : []
      setItems(rows)
      setTotal(typeof json.total === 'number' ? json.total : rows.length)
      setTotalAll(typeof json.totalAll === 'number' ? json.totalAll : rows.length)
      setSudahCount(typeof json.sudahCount === 'number' ? json.sudahCount : 0)
      setBelumCount(typeof json.belumCount === 'number' ? json.belumCount : 0)
      setTotalPages(typeof json.totalPages === 'number' ? json.totalPages : 1)
      if (Array.isArray(json.kecList)) setKecList(json.kecList)
      if (Array.isArray(json.kategoriList)) setKategoriList(json.kategoriList)
      if (Array.isArray(json.skalaList)) setSkalaList(json.skalaList)
      if (Array.isArray(json.usernameList)) setUsernameList(json.usernameList)
    } catch (err) {
      console.error('Failed to load konfirmasi_tenaga_kerja:', err)
    } finally {
      if (showSpinner) setLoading(false)
    }
  }, [page, pageSize, debouncedQuery, kecFilter, kategoriFilter, skalaFilter, statusFilter, usernameFilter, sortBy, sortDir, loginUser, loginName, loginRole])

  function toggleSort(col: string) {
    if (sortBy === col) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(col)
      setSortDir('asc')
    }
    setPage(1)
  }

  function renderSortHeader(col: string, label: string, opts?: { align?: 'left' | 'right'; bg?: string; color?: string }) {
    const active = sortBy === col
    const indicator = active ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ' ⇅'
    return (
      <th
        onClick={() => toggleSort(col)}
        title={`Urutkan berdasarkan ${label}`}
        style={{
          padding: '10px 10px',
          color: active ? '#0284c7' : (opts?.color || '#475569'),
          background: opts?.bg,
          textAlign: opts?.align || 'left',
          cursor: 'pointer',
          userSelect: 'none',
          whiteSpace: 'nowrap',
        }}
      >
        {label}
        <span style={{ fontSize: 10, opacity: active ? 1 : 0.45 }}>{indicator}</span>
      </th>
    )
  }

  useEffect(() => {
    loadData(true)
  }, [loadData])

  function getDraft(item: CheckTenagaKerjaRecord) {
    if (drafts[item.id]) return drafts[item.id]
    return {
      lk: item.tkLakiKonfirm !== null ? String(item.tkLakiKonfirm) : '',
      pr: item.tkPrKonfirm !== null ? String(item.tkPrKonfirm) : '',
      tot: item.totalTkKonfirm !== null ? String(item.totalTkKonfirm) : '',
      dibayar: item.tkDibayar !== null ? String(item.tkDibayar) : '',
      tdkDibayar: item.tkTdkDibayar !== null ? String(item.tkTdkDibayar) : '',
      pendapatan: item.pendapatan || '',
      gaji: item.gaji || '',
      kegUtama: item.kegUtama || '',
      catatan: item.catatan || '',
    }
  }

  function updateDraft(item: CheckTenagaKerjaRecord, field: 'lk' | 'pr' | 'tot' | 'dibayar' | 'tdkDibayar' | 'pendapatan' | 'gaji' | 'kegUtama' | 'catatan', val: string) {
    const clean = field === 'pendapatan' || field === 'gaji' || field === 'kegUtama' || field === 'catatan' ? val : val.replace(/[^0-9]/g, '')
    setDrafts(prev => {
      const cur = prev[item.id] || {
        lk: item.tkLakiKonfirm !== null ? String(item.tkLakiKonfirm) : '',
        pr: item.tkPrKonfirm !== null ? String(item.tkPrKonfirm) : '',
        tot: item.totalTkKonfirm !== null ? String(item.totalTkKonfirm) : '',
        dibayar: item.tkDibayar !== null ? String(item.tkDibayar) : '',
        tdkDibayar: item.tkTdkDibayar !== null ? String(item.tkTdkDibayar) : '',
        pendapatan: item.pendapatan || '',
        gaji: item.gaji || '',
        kegUtama: item.kegUtama || '',
        catatan: item.catatan || '',
      }
      const next = { ...cur, [field]: clean }
      if (field === 'lk' || field === 'pr') {
        const lkNum = next.lk === '' ? 0 : parseInt(next.lk, 10)
        const prNum = next.pr === '' ? 0 : parseInt(next.pr, 10)
        next.tot = next.lk === '' && next.pr === '' ? '' : String(lkNum + prNum)
      }
      return { ...prev, [item.id]: next }
    })
  }

  async function saveRow(item: CheckTenagaKerjaRecord) {
    const d = getDraft(item)
    if (d.lk === '' && d.pr === '' && d.tot === '' && d.dibayar === '' && d.tdkDibayar === '' && !d.pendapatan.trim() && !d.gaji.trim() && !d.kegUtama.trim() && !d.catatan.trim()) {
      window.alert('Isi minimal satu kolom konfirmasi tenaga kerja terlebih dahulu.')
      return
    }
    setSavingId(item.id)
    try {
      const confirmedBy = currentUser?.name || currentUser?.username || 'Petugas'
      const res = await fetch('/api/check-tenaga-kerja', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: item.id,
          assignmentId: item.assignmentId,
          tkLakiKonfirm: d.lk === '' ? 0 : parseInt(d.lk, 10),
          tkPrKonfirm: d.pr === '' ? 0 : parseInt(d.pr, 10),
          totalTkKonfirm: d.tot === '' ? (parseInt(d.lk || '0', 10) + parseInt(d.pr || '0', 10)) : parseInt(d.tot, 10),
          tkDibayar: d.dibayar === '' ? null : parseInt(d.dibayar, 10),
          tkTdkDibayar: d.tdkDibayar === '' ? null : parseInt(d.tdkDibayar, 10),
          pendapatan: d.pendapatan,
          gaji: d.gaji,
          kegUtama: d.kegUtama,
          catatan: d.catatan,
          username: item.username || currentUser?.username || '',
          confirmedBy,
        }),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok) {
        window.alert(json?.error || 'Gagal menyimpan data tenaga kerja.')
        return
      }
      if (json?.item) {
        setItems(prev => prev.map(r => (r.id === item.id ? json.item : r)))
        if (!item.isConfirmed) {
          setSudahCount(c => c + 1)
          setBelumCount(c => Math.max(0, c - 1))
        }
      }
      setToast(`Konfirmasi TK ${item.namaUsaha} tersimpan`)
      setTimeout(() => setToast(''), 2800)
    } catch (err) {
      console.error('Failed to save check_tenaga_kerja:', err)
      window.alert('Terjadi kesalahan saat menyimpan data.')
    } finally {
      setSavingId(null)
    }
  }

  function downloadTkTemplate() {
    const headers = [
      'assignment_id', 'code_identity', 'KEC', 'DESA', 'kategori', 'kbli_akhir',
      'nama_usaha', 'skala_usaha', 'tahun_operasi', 'tk_laki', 'tk_pr', 'total_tk_jkn',
      'tk_laki_konfirm', 'tk_pr_konfirm', 'total_tk_konfirm', 'tk_dibayar', 'tk_tdk_dibayar', 'pendapatan', 'gaji',
      'keg_utama', 'biaya_produksi', 'biaya_pembelian', 'operasional', 'non_operasional', 'total_pengeluaran', 'keterangan', 'catatan',
      'username',
    ]
    const sample = [
      'TBN-TK-010', '3523010010', 'Bancar', 'Bulu Meduro', 'G', '47111',
      'Warung Contoh', 'Mikro', '2021', '2', '3', '5', '', '', '', '', '', '15000000', '4500000',
      'Perdagangan eceran barang kelontong', '0', '8000000', '1500000', '200000', '9700000', 'Sesuai kondisi lapangan', '',
      'dwi.santoso',
    ]
    const csvContent = `${headers.join(',')}\n${sample.map(v => `"${v}"`).join(',')}\n`
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'template_import_konfirmasi_tenaga_kerja.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleTkCsvChange(e: React.ChangeEvent<HTMLInputElement>) {
    setImportError('')
    const file = e.target.files?.[0]
    if (!file) return
    setImportFileName(file.name)
    const reader = new FileReader()
    reader.onload = ev => {
      try {
        const parsed = parseCsv(String(ev.target?.result || ''))
        if (!parsed.rows || parsed.rows.length === 0) {
          setImportError('File CSV kosong atau tidak memiliki baris data yang valid.')
          setImportRows([])
          setImportHeaders([])
          return
        }
        setImportRows(parsed.rows)
        setImportHeaders(parsed.headers)
      } catch {
        setImportError('Gagal membaca file CSV.')
      }
    }
    reader.readAsText(file)
  }

  async function executeTkCsvImport() {
    if (importRows.length === 0) return
    setImportLoading(true)
    setImportError('')
    const totalRows = importRows.length
    setImportProgress({ done: 0, total: totalRows })
    const batchSize = 250
    let totalImported = 0

    try {
      const confirmedBy = currentUser?.name || currentUser?.username || 'Petugas'
      for (let i = 0; i < totalRows; i += batchSize) {
        const chunk = importRows.slice(i, i + batchSize)
        const res = await fetch('/api/check-tenaga-kerja', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'import', rows: chunk, confirmedBy, loginRole: currentUser?.role || '' }),
        })
        const json = await res.json().catch(() => null)
        if (!res.ok) throw new Error(json?.error || 'Gagal mengimpor CSV')
        totalImported += json?.importedCount || 0
        setImportProgress({ done: Math.min(i + chunk.length, totalRows), total: totalRows })
      }
      setImportOpen(false)
      setImportRows([])
      await loadData(true)
      setToast(`Berhasil mengimpor ${totalImported} baris Check Tenaga Kerja`)
      setTimeout(() => setToast(''), 3000)
    } catch (err: any) {
      setImportError(err?.message || 'Terjadi kesalahan saat mengimpor CSV.')
    } finally {
      setImportLoading(false)
      setImportProgress(null)
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow blue">VERIFIKASI TENAGA KERJA</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1>Check Tenaga Kerja, Pendapatan, Keg Utama</h1>
            <span
              style={{
                background: isAdmin ? '#f0fdf4' : '#eff6ff',
                color: isAdmin ? '#166534' : '#1d4ed8',
                border: isAdmin ? '1px solid #bbf7d0' : '1px solid #bfdbfe',
                fontSize: 12,
                fontWeight: 700,
                padding: '3px 10px',
                borderRadius: 999,
              }}
            >
              {isAdmin ? 'Admin: Semua Data' : `Filter User: ${loginUser || loginName || '-'}`}
            </span>
          </div>
          <p className="muted">Pengecekan jumlah tenaga kerja JKN dan input konfirmasi (tk_laki_konfirm, tk_pr_konfirm, total_tk_konfirm) per usaha.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {isAdmin && (
            <>
              <button className="outline" onClick={downloadTkTemplate}>
                <Download style={{ width: 15, height: 15 }} /> Template CSV
              </button>
              <button
                className="primary"
                onClick={() => {
                  setImportError('')
                  setImportRows([])
                  setImportFileName('')
                  setImportHeaders([])
                  setImportOpen(true)
                }}
              >
                <Upload style={{ width: 15, height: 15 }} /> Import CSV
              </button>
            </>
          )}
          <button className="outline" onClick={() => loadData(true)} disabled={loading}>
            <RotateCw className={loading ? 'spin' : ''} style={{ width: 15, height: 15 }} /> Muat Ulang
          </button>
        </div>
      </div>

      {toast && (
        <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 10, background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
          <CheckCircle2 style={{ width: 16, height: 16 }} /> {toast}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, marginBottom: 16 }}>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Total Usaha</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{totalAll}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>Sudah Dicek</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#059669', marginTop: 4 }}>{sudahCount}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#d97706', fontWeight: 600 }}>Belum Dicek</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#d97706', marginTop: 4 }}>{belumCount}</div>
        </div>
      </div>

      <section className="panel table-panel">
        <div className="table-toolbar" style={{ flexWrap: 'wrap', gap: 8 }}>
          <div className="search-box" style={{ flex: '1 1 240px' }}>
            <Search />
            <input
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              placeholder="Cari assignment_id, code_identity, KEC, DESA, nama_usaha, KBLI..."
            />
          </div>
          <select value={kecFilter} onChange={e => { setKecFilter(e.target.value); setPage(1) }}>
            <option value="Semua">Semua KEC</option>
            {kecList.map(k => <option key={k} value={k}>{k}</option>)}
          </select>
          <select value={kategoriFilter} onChange={e => { setKategoriFilter(e.target.value); setPage(1) }}>
            <option value="Semua">Semua Kategori</option>
            {kategoriList.map(k => <option key={k} value={k}>{k}</option>)}
          </select>
          <select value={skalaFilter} onChange={e => { setSkalaFilter(e.target.value); setPage(1) }}>
            <option value="Semua">Semua Skala</option>
            {skalaList.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1) }}>
            <option value="Semua">Semua Status</option>
            <option value="Belum Dicek">Belum Dicek</option>
            <option value="Sudah Dicek">Sudah Dicek</option>
          </select>
          {isAdmin && usernameList.length > 0 && (
            <select value={usernameFilter} onChange={e => { setUsernameFilter(e.target.value); setPage(1) }}>
              <option value="Semua">Semua User</option>
              {usernameList.map(u => <option key={u} value={u}>{u}</option>)}
            </select>
          )}
          <select value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1) }}>
            <option value={10}>10 / hal</option>
            <option value={20}>20 / hal</option>
            <option value={50}>50 / hal</option>
            <option value={100}>100 / hal</option>
          </select>
          <div style={{ position: 'relative' }} onClick={e => e.stopPropagation()}>
            <button
              type="button"
              className="outline"
              onClick={() => setColMenuOpen(o => !o)}
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Eye style={{ width: 15, height: 15 }} /> Pilih Kolom ({visibleCount}/{allColumns.length})
              <ChevronDown style={{ width: 14, height: 14 }} />
            </button>
            {colMenuOpen && (
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 'calc(100% + 6px)',
                  width: 260,
                  maxHeight: 360,
                  overflowY: 'auto',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: 10,
                  boxShadow: '0 10px 25px rgba(15, 23, 42, 0.14)',
                  padding: 10,
                  zIndex: 40,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', gap: 6, paddingBottom: 6, borderBottom: '1px solid #e2e8f0' }}>
                  <button
                    type="button"
                    className="outline"
                    style={{ flex: 1, fontSize: 11, padding: '4px 6px' }}
                    onClick={() => {
                      const next: Record<string, boolean> = {}
                      allColumns.forEach(c => { next[c.id] = true })
                      setVisibleCols(next)
                    }}
                  >
                    Semua
                  </button>
                  <button
                    type="button"
                    className="outline"
                    style={{ flex: 1, fontSize: 11, padding: '4px 6px' }}
                    onClick={() => {
                      const compact = new Set(['namaUsaha', 'kec', 'desa', 'totalTkJkn', 'tkLakiKonfirm', 'tkPrKonfirm', 'totalTkKonfirm', 'pendapatan', 'gaji', 'kegUtama', 'totalPengeluaran', 'username'])
                      const next: Record<string, boolean> = {}
                      allColumns.forEach(c => { next[c.id] = compact.has(c.id) })
                      setVisibleCols(next)
                    }}
                  >
                    Ringkas
                  </button>
                </div>
                {allColumns.map(col => (
                  <label
                    key={col.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 12.5,
                      color: '#1e293b',
                      cursor: 'pointer',
                      padding: '2px 4px',
                      borderRadius: 4,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isColVisible(col.id)}
                      onChange={() =>
                        setVisibleCols(prev => ({ ...prev, [col.id]: !(prev[col.id] !== false) }))
                      }
                      style={{ accentColor: '#0284c7' }}
                    />
                    <span>{col.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="table-scroll" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, whiteSpace: 'nowrap' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                {renderSortHeader('id', 'No')}
                {isColVisible('assignmentId') && renderSortHeader('assignment_id', 'assignment_id')}
                {isColVisible('codeIdentity') && renderSortHeader('code_identity', 'code_identity')}
                {isColVisible('kec') && renderSortHeader('kec', 'KEC')}
                {isColVisible('desa') && renderSortHeader('desa', 'DESA')}
                {isColVisible('kategori') && renderSortHeader('kategori', 'kategori')}
                {isColVisible('kbliAkhir') && renderSortHeader('kbli_akhir', 'kbli_akhir')}
                {isColVisible('namaUsaha') && renderSortHeader('nama_usaha', 'nama_usaha')}
                {isColVisible('skalaUsaha') && renderSortHeader('skala_usaha', 'skala_usaha')}
                {isColVisible('tahunOperasi') && renderSortHeader('tahun_operasi', 'tahun_operasi')}
                {isColVisible('tkLaki') && renderSortHeader('tk_laki', 'tk_laki', { align: 'right' })}
                {isColVisible('tkPr') && renderSortHeader('tk_pr', 'tk_pr', { align: 'right' })}
                {isColVisible('totalTkJkn') && renderSortHeader('total_tk_jkn', 'total_tk_jkn', { align: 'right' })}
                {isColVisible('tkLakiKonfirm') && renderSortHeader('tk_laki_konfirm', 'tk_laki_konfirm', { bg: '#f0f9ff', color: '#0369a1' })}
                {isColVisible('tkPrKonfirm') && renderSortHeader('tk_pr_konfirm', 'tk_pr_konfirm', { bg: '#f0f9ff', color: '#0369a1' })}
                {isColVisible('totalTkKonfirm') && renderSortHeader('total_tk_konfirm', 'total_tk_konfirm', { bg: '#f0f9ff', color: '#0369a1' })}
                {isColVisible('tkDibayar') && renderSortHeader('tk_dibayar', 'tk_dibayar', { bg: '#f0f9ff', color: '#0369a1' })}
                {isColVisible('tkTdkDibayar') && renderSortHeader('tk_tdk_dibayar', 'tk_tdk_dibayar', { bg: '#f0f9ff', color: '#0369a1' })}
                {isColVisible('pendapatan') && renderSortHeader('pendapatan', 'pendapatan', { bg: '#f0f9ff', color: '#0369a1' })}
                {isColVisible('gaji') && renderSortHeader('gaji', 'gaji', { bg: '#f0f9ff', color: '#0369a1' })}
                {isColVisible('kegUtama') && renderSortHeader('keg_utama', 'keg_utama', { bg: '#f0f9ff', color: '#0369a1' })}
                {isColVisible('biayaProduksi') && renderSortHeader('biaya_produksi', 'biaya_produksi', { align: 'right' })}
                {isColVisible('biayaPembelian') && renderSortHeader('biaya_pembelian', 'biaya_pembelian', { align: 'right' })}
                {isColVisible('operasional') && renderSortHeader('operasional', 'operasional', { align: 'right' })}
                {isColVisible('nonOperasional') && renderSortHeader('non_operasional', 'non_operasional', { align: 'right' })}
                {isColVisible('totalPengeluaran') && renderSortHeader('total_pengeluaran', 'total_pengeluaran', { align: 'right' })}
                {isColVisible('keterangan') && renderSortHeader('keterangan', 'keterangan')}
                {isColVisible('catatan') && renderSortHeader('catatan', 'catatan', { bg: '#f0f9ff', color: '#0369a1' })}
                {isColVisible('username') && renderSortHeader('username', 'username')}
                {renderSortHeader('status', 'Status / Aksi')}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={visibleCount + 2} style={{ padding: 32, textAlign: 'center', color: '#64748b' }}>
                    Memuat data Check Tenaga Kerja...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={visibleCount + 2} style={{ padding: 32, textAlign: 'center', color: '#64748b' }}>
                    Tidak ada data pada tabel <code>konfirmasi_tenaga_kerja</code>.
                  </td>
                </tr>
              ) : (
                items.map((item, idx) => {
                  const d = getDraft(item)
                  const isSaving = savingId === item.id
                  const rowNo = (page - 1) * pageSize + idx + 1
                  return (
                    <tr
                      key={`${item.id}-${item.assignmentId}`}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        background: item.isConfirmed ? '#f8fffc' : '#ffffff',
                      }}
                    >
                      <td style={{ padding: '8px 10px', color: '#64748b' }}>{rowNo}</td>
                      {isColVisible('assignmentId') && <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>{item.assignmentId}</td>}
                      {isColVisible('codeIdentity') && <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>{item.codeIdentity}</td>}
                      {isColVisible('kec') && <td style={{ padding: '8px 10px' }}>{item.kec}</td>}
                      {isColVisible('desa') && <td style={{ padding: '8px 10px' }}>{item.desa}</td>}
                      {isColVisible('kategori') && <td style={{ padding: '8px 10px' }}>{item.kategori}</td>}
                      {isColVisible('kbliAkhir') && <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>{item.kbliAkhir}</td>}
                      {isColVisible('namaUsaha') && <td style={{ padding: '8px 10px', fontWeight: 600, maxWidth: 220, whiteSpace: 'normal' }}>{item.namaUsaha}</td>}
                      {isColVisible('skalaUsaha') && <td style={{ padding: '8px 10px' }}>{item.skalaUsaha}</td>}
                      {isColVisible('tahunOperasi') && <td style={{ padding: '8px 10px' }}>{item.tahunOperasi}</td>}
                      {isColVisible('tkLaki') && <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 600 }}>{item.tkLaki}</td>}
                      {isColVisible('tkPr') && <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 600 }}>{item.tkPr}</td>}
                      {isColVisible('totalTkJkn') && <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>{item.totalTkJkn}</td>}
                      {isColVisible('tkLakiKonfirm') && (
                        <td style={{ padding: '8px 10px', background: '#f8fcff' }}>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={d.lk}
                            onChange={e => updateDraft(item, 'lk', e.target.value)}
                            placeholder="0"
                            style={{ width: 68, padding: '5px 7px', borderRadius: 6, border: '1px solid #cbd5e1', textAlign: 'right', fontSize: 12.5 }}
                          />
                        </td>
                      )}
                      {isColVisible('tkPrKonfirm') && (
                        <td style={{ padding: '8px 10px', background: '#f8fcff' }}>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={d.pr}
                            onChange={e => updateDraft(item, 'pr', e.target.value)}
                            placeholder="0"
                            style={{ width: 68, padding: '5px 7px', borderRadius: 6, border: '1px solid #cbd5e1', textAlign: 'right', fontSize: 12.5 }}
                          />
                        </td>
                      )}
                      {isColVisible('totalTkKonfirm') && (
                        <td style={{ padding: '8px 10px', background: '#f8fcff' }}>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={d.tot}
                            onChange={e => updateDraft(item, 'tot', e.target.value)}
                            placeholder="0"
                            style={{ width: 74, padding: '5px 7px', borderRadius: 6, border: '1px solid #93c5fd', background: '#fff', textAlign: 'right', fontWeight: 700, fontSize: 12.5 }}
                          />
                        </td>
                      )}
                      {isColVisible('tkDibayar') && (
                        <td style={{ padding: '8px 10px', background: '#f8fcff' }}>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={d.dibayar}
                            onChange={e => updateDraft(item, 'dibayar', e.target.value)}
                            placeholder="0"
                            style={{ width: 68, padding: '5px 7px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', textAlign: 'right', fontSize: 12.5 }}
                          />
                        </td>
                      )}
                      {isColVisible('tkTdkDibayar') && (
                        <td style={{ padding: '8px 10px', background: '#f8fcff' }}>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={d.tdkDibayar}
                            onChange={e => updateDraft(item, 'tdkDibayar', e.target.value)}
                            placeholder="0"
                            style={{ width: 68, padding: '5px 7px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', textAlign: 'right', fontSize: 12.5 }}
                          />
                        </td>
                      )}
                      {isColVisible('pendapatan') && (
                        <td style={{ padding: '8px 10px', background: '#f8fcff' }}>
                          <input
                            type="text"
                            value={d.pendapatan}
                            onChange={e => updateDraft(item, 'pendapatan', e.target.value)}
                            placeholder="0"
                            style={{ width: 110, padding: '5px 7px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', textAlign: 'right', fontSize: 12.5 }}
                          />
                        </td>
                      )}
                      {isColVisible('gaji') && (
                        <td style={{ padding: '8px 10px', background: '#f8fcff' }}>
                          <input
                            type="text"
                            value={d.gaji}
                            onChange={e => updateDraft(item, 'gaji', e.target.value)}
                            placeholder="0"
                            style={{ width: 110, padding: '5px 7px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', textAlign: 'right', fontSize: 12.5 }}
                          />
                        </td>
                      )}
                      {isColVisible('kegUtama') && (
                        <td style={{ padding: '8px 10px', background: '#f8fcff' }}>
                          <input
                            type="text"
                            value={d.kegUtama}
                            onChange={e => updateDraft(item, 'kegUtama', e.target.value)}
                            placeholder="Isi keg_utama..."
                            style={{ width: 200, padding: '5px 7px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', fontSize: 12.5 }}
                          />
                        </td>
                      )}
                      {isColVisible('biayaProduksi') && <td style={{ padding: '8px 10px', textAlign: 'right', fontFamily: 'monospace' }}>{Number(item.biayaProduksi || 0).toLocaleString('id-ID')}</td>}
                      {isColVisible('biayaPembelian') && <td style={{ padding: '8px 10px', textAlign: 'right', fontFamily: 'monospace' }}>{Number(item.biayaPembelian || 0).toLocaleString('id-ID')}</td>}
                      {isColVisible('operasional') && <td style={{ padding: '8px 10px', textAlign: 'right', fontFamily: 'monospace' }}>{Number(item.operasional || 0).toLocaleString('id-ID')}</td>}
                      {isColVisible('nonOperasional') && <td style={{ padding: '8px 10px', textAlign: 'right', fontFamily: 'monospace' }}>{Number(item.nonOperasional || 0).toLocaleString('id-ID')}</td>}
                      {isColVisible('totalPengeluaran') && <td style={{ padding: '8px 10px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: '#0f172a' }}>{Number(item.totalPengeluaran || 0).toLocaleString('id-ID')}</td>}
                      {isColVisible('keterangan') && <td style={{ padding: '8px 10px', maxWidth: 220, whiteSpace: 'normal' }}>{item.keterangan || '-'}</td>}
                      {isColVisible('catatan') && (
                        <td style={{ padding: '8px 10px', background: '#f8fcff' }}>
                          <input
                            type="text"
                            value={d.catatan}
                            onChange={e => updateDraft(item, 'catatan', e.target.value)}
                            placeholder="Isi catatan..."
                            style={{ width: 200, padding: '5px 7px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', fontSize: 12.5 }}
                          />
                        </td>
                      )}
                      {isColVisible('username') && (
                        <td style={{ padding: '8px 10px', fontFamily: 'monospace', color: '#475569' }}>
                          {item.username || '-'}
                        </td>
                      )}
                      <td style={{ padding: '8px 10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span className={item.isConfirmed ? 'badge done' : 'badge pending'}>
                            {item.status}
                          </span>
                          <button
                            className="primary"
                            disabled={isSaving}
                            onClick={() => saveRow(item)}
                            style={{ padding: '5px 10px', fontSize: 12 }}
                          >
                            {isSaving ? '...' : 'Simpan'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer" style={{ flexWrap: 'wrap', gap: 10 }}>
          <span>
            Menampilkan {items.length} dari {total} data (Halaman {page} dari {totalPages})
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="outline" disabled={page <= 1 || loading} onClick={() => setPage(p => Math.max(1, p - 1))}>
              Sebelumnya
            </button>
            <button className="outline" disabled={page >= totalPages || loading} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>
              Berikutnya
            </button>
          </div>
        </div>
      </section>

      {importOpen && (
        <div className="modal-backdrop" onClick={() => !importLoading && setImportOpen(false)}>
          <div className="user-modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <p className="eyebrow blue">IMPORT DATA CSV</p>
                <h2>Import ke Tabel konfirmasi_tenaga_kerja</h2>
              </div>
              <button className="close-modal" disabled={importLoading} onClick={() => setImportOpen(false)}>
                <X />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                Unggah file CSV berisi kolom <code>assignment_id, code_identity, KEC, DESA, kategori, kbli_akhir, nama_usaha, skala_usaha, tahun_operasi, tk_laki, tk_pr, total_tk_jkn, pendapatan, gaji, username</code>.
              </p>
              <input
                type="file"
                accept=".csv,text/csv"
                disabled={importLoading}
                onChange={handleTkCsvChange}
                style={{ padding: 10, border: '1px dashed #94a3b8', borderRadius: 8, background: '#f8fafc', fontSize: 13 }}
              />
              {importError && (
                <div style={{ padding: '10px 12px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 13 }}>
                  {importError}
                </div>
              )}
              {importRows.length > 0 && (
                <div style={{ padding: '12px', borderRadius: 8, background: '#f0f9ff', border: '1px solid #bae6fd', fontSize: 13, color: '#0c4a6e' }}>
                  <div><strong>File:</strong> {importFileName}</div>
                  <div><strong>Jumlah baris:</strong> {importRows.length} baris</div>
                  <div style={{ marginTop: 4, fontSize: 12, color: '#0369a1' }}>
                    <strong>Kolom ({importHeaders.length}):</strong> {importHeaders.slice(0, 8).join(', ')}{importHeaders.length > 8 ? ', ...' : ''}
                  </div>
                </div>
              )}
              {importProgress && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600 }}>
                    <span>Mengimpor...</span>
                    <span>{importProgress.done} / {importProgress.total}</span>
                  </div>
                  <div style={{ width: '100%', height: 8, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
                    <div style={{ width: `${Math.round((importProgress.done / Math.max(1, importProgress.total)) * 100)}%`, height: '100%', background: '#0284c7' }} />
                  </div>
                </div>
              )}
            </div>
            <div className="modal-actions" style={{ marginTop: 16 }}>
              <button className="outline" disabled={importLoading} onClick={() => setImportOpen(false)}>Batal</button>
              <button className="primary" disabled={importLoading || importRows.length === 0} onClick={executeTkCsvImport}>
                {importLoading ? 'Mengimpor...' : `Impor ${importRows.length || ''} Data`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function ProgressTenagaKerjaPage() {
  const [rows, setRows] = useState<PegawaiKonfirmasiRow[]>([])
  const [summary, setSummary] = useState({
    totalPegawai: 0,
    totalTarget: 0,
    totalProgress: 0,
    totalSisa: 0,
    totalPersentase: 0,
  })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')

  const loadProgress = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/check-tenaga-kerja/progress?_t=${Date.now()}`, { cache: 'no-store' })
      const json = await res.json().catch(() => null)
      if (!res.ok) {
        setError(json?.error || 'Gagal memuat progress check tenaga kerja.')
        setRows([])
        return
      }
      setRows(Array.isArray(json?.data) ? json.data : [])
      if (json?.summary) {
        setSummary(json.summary)
      }
    } catch (err) {
      console.error('Failed to load progress tenaga kerja:', err)
      setError('Terjadi kesalahan saat memuat progress check tenaga kerja.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadProgress()
  }, [loadProgress])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(r =>
      [r.fullName, r.userName, r.role, r.bidang].some(v => (v || '').toLowerCase().includes(q))
    )
  }, [rows, search])

  function exportProgressPdf() {
    if (filtered.length === 0) return
    const totalTarget = filtered.reduce((s, r) => s + r.target, 0)
    const totalProgress = filtered.reduce((s, r) => s + r.progress, 0)
    const totalSisa = filtered.reduce((s, r) => s + r.sisa, 0)
    const totalPersentase = totalTarget > 0 ? Math.round((totalProgress / totalTarget) * 1000) / 10 : 0

    downloadProgressRekapPdf({
      title: 'Rekap Progress Check Tenaga Kerja, Pendapatan dan Keg. Utama',
      subtitle: 'Rekapitulasi target, progress, sisa, dan persentase konfirmasi seluruh pegawai',
      summary: {
        totalPegawai: filtered.length,
        totalTarget,
        totalProgress,
        totalSisa,
        totalPersentase,
      },
      rows: filtered.map(r => ({
        fullName: r.fullName,
        userName: r.userName,
        bidang: r.bidang,
        target: r.target,
        progress: r.progress,
        sisa: r.sisa,
        persentase: r.persentase,
      })),
      filename: `rekap_progress_tenaga_kerja_${new Date().toISOString().slice(0, 10)}.pdf`,
    })
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow blue">MONITORING PROGRESS</p>
          <h1>Progress Check Tenaga Kerja, Pendapatan and Keg Utama</h1>
          <p className="muted">Rekapitulasi target, progress, sisa, dan persentase pengecekan tenaga kerja seluruh pegawai.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="outline" onClick={exportProgressPdf} disabled={loading || filtered.length === 0} title="Unduh rekapitulasi ke format PDF">
            <Download style={{ width: 15, height: 15 }} /> Unduh Rekap PDF
          </button>
          <button className="outline" onClick={loadProgress} disabled={loading}>
            <RotateCw className={loading ? 'spin' : ''} style={{ width: 15, height: 15 }} /> Muat Ulang
          </button>
        </div>
      </div>

      {error && (
        <div style={{ marginBottom: 14, padding: '12px 14px', borderRadius: 10, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 13 }}>
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12, marginBottom: 16 }}>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Total Pegawai</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{summary.totalPegawai}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Total Target</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{summary.totalTarget}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>Total Progress</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#059669', marginTop: 4 }}>{summary.totalProgress}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#d97706', fontWeight: 600 }}>Total Sisa</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#d97706', marginTop: 4 }}>{summary.totalSisa}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#0284c7', fontWeight: 600 }}>Persentase Total</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0284c7', marginTop: 4 }}>{summary.totalPersentase}%</div>
        </div>
      </div>

      <section className="panel table-panel">
        <div className="table-toolbar">
          <div className="search-box" style={{ flex: '1 1 280px' }}>
            <Search />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Cari nama pegawai, username, atau bidang..."
            />
          </div>
        </div>

        <div className="table-scroll" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569', width: 56 }}>No</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569' }}>Pegawai</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569', textAlign: 'right' }}>Target</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569', textAlign: 'right' }}>Progress</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569', textAlign: 'right' }}>Sisa</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, color: '#475569', minWidth: 190 }}>Persentase</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ padding: 32, textAlign: 'center', color: '#64748b' }}>
                    Memuat data progress tenaga kerja...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: 32, textAlign: 'center', color: '#64748b' }}>
                    Tidak ada data pegawai yang ditemukan.
                  </td>
                </tr>
              ) : (
                filtered.map((row, idx) => {
                  const pctColor =
                    row.persentase >= 100
                      ? '#059669'
                      : row.persentase >= 50
                      ? '#0284c7'
                      : '#d97706'
                  return (
                    <tr key={row.key} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '12px 14px', color: '#64748b', fontWeight: 600 }}>{idx + 1}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{row.fullName}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          @{row.userName}
                          {row.bidang && row.bidang !== '-' ? ` • ${row.bidang}` : ''}
                          {row.role && row.role !== '-' ? ` • ${row.role}` : ''}
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>
                        {row.target}
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: '#059669' }}>
                        {row.progress}
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: row.sisa > 0 ? '#d97706' : '#64748b' }}>
                        {row.sisa}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ flex: 1, height: 8, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${Math.min(100, Math.max(0, row.persentase))}%`,
                                height: '100%',
                                background: pctColor,
                                borderRadius: 999,
                                transition: 'width 0.25s ease',
                              }}
                            />
                          </div>
                          <span style={{ minWidth: 52, textAlign: 'right', fontWeight: 800, color: pctColor }}>
                            {row.persentase}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
            {!loading && filtered.length > 0 && (
              <tfoot>
                <tr style={{ background: '#f8fafc', borderTop: '2px solid #cbd5e1', fontWeight: 800 }}>
                  <td colSpan={2} style={{ padding: '12px 14px', color: '#0f172a' }}>
                    Total ({filtered.length} pegawai)
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', color: '#0f172a' }}>
                    {filtered.reduce((s, r) => s + r.target, 0)}
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', color: '#059669' }}>
                    {filtered.reduce((s, r) => s + r.progress, 0)}
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', color: '#d97706' }}>
                    {filtered.reduce((s, r) => s + r.sisa, 0)}
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', color: '#0284c7' }}>
                    {(() => {
                      const t = filtered.reduce((s, r) => s + r.target, 0)
                      const p = filtered.reduce((s, r) => s + r.progress, 0)
                      return t > 0 ? `${Math.round((p / t) * 1000) / 10}%` : '0%'
                    })()}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>
    </>
  )
}

type SeleksiMitraRecord = {
  no: number
  namaLengkap: string
  nik: string
  provinsi: string
  kabupatenKota: string
  kecamatan: string
  desaKelurahan: string
  detailAlamat: string
  email: string
  noTelepon: string
  statusRoster: string
  statusUndangan: string
  statusAkun: string
  provenanceTransfer: string
  alasanPermintaan: string
  sosial: boolean
  produksi: boolean
  distribusi: boolean
  neraca: boolean
  epss: boolean
  plsUmum: boolean
}

function SeleksiMitraPage({ currentUser }: { currentUser: any }) {
  const [items, setItems] = useState<SeleksiMitraRecord[]>([])
  const [summary, setSummary] = useState({
    totalAll: 0,
    uniqueSelected: 0,
    sosial: 0,
    produksi: 0,
    distribusi: 0,
    neraca: 0,
    epss: 0,
    plsUmum: 0,
  })
  const [loading, setLoading] = useState(true)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [kecamatanFilter, setKecamatanFilter] = useState('Semua')
  const [rosterFilter, setRosterFilter] = useState('Semua')
  const [bidangFilter, setBidangFilter] = useState('Semua')
  const [kecamatanList, setKecamatanList] = useState<string[]>([])
  const [rosterList, setRosterList] = useState<string[]>([])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [savingNo, setSavingNo] = useState<number | null>(null)
  const [toast, setToast] = useState('')
  const [importOpen, setImportOpen] = useState(false)
  const [importRows, setImportRows] = useState<Record<string, string>[]>([])
  const [importFileName, setImportFileName] = useState('')
  const [importHeaders, setImportHeaders] = useState<string[]>([])
  const [importLoading, setImportLoading] = useState(false)
  const [importProgress, setImportProgress] = useState<{ done: number; total: number } | null>(null)
  const [importError, setImportError] = useState('')
  const [colMenuOpen, setColMenuOpen] = useState(false)

  const allColumns = useMemo(() => [
    { id: 'namaLengkap', label: 'nama_lengkap' },
    { id: 'nik', label: 'nik' },
    { id: 'sosial', label: 'Sosial' },
    { id: 'produksi', label: 'Produksi' },
    { id: 'distribusi', label: 'Distribusi' },
    { id: 'neraca', label: 'Neraca' },
    { id: 'epss', label: 'EPSS' },
    { id: 'plsUmum', label: 'PLS/Umum' },
    { id: 'kecamatan', label: 'kecamatan' },
    { id: 'desaKelurahan', label: 'desa_kelurahan' },
    { id: 'provinsi', label: 'provinsi' },
    { id: 'kabupatenKota', label: 'kabupaten_kota' },
    { id: 'detailAlamat', label: 'detail_alamat' },
    { id: 'email', label: 'email' },
    { id: 'noTelepon', label: 'no_telepon' },
    { id: 'statusRoster', label: 'status_roster' },
    { id: 'statusUndangan', label: 'status_undangan' },
    { id: 'statusAkun', label: 'status_akun' },
    { id: 'provenanceTransfer', label: 'provenance_transfer' },
    { id: 'alasanPermintaan', label: 'alasan_permintaan' },
  ], [])

  const [visibleCols, setVisibleCols] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {}
    allColumns.forEach(c => { initial[c.id] = true })
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('seleksi_mitra_visible_cols')
        if (saved) {
          const parsed = JSON.parse(saved)
          if (parsed && typeof parsed === 'object') {
            return { ...initial, ...parsed }
          }
        }
      } catch {}
    }
    return initial
  })

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('seleksi_mitra_visible_cols', JSON.stringify(visibleCols))
      } catch {}
    }
  }, [visibleCols])

  useEffect(() => {
    if (!colMenuOpen) return
    const close = () => setColMenuOpen(false)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [colMenuOpen])

  const isColVisible = (id: string) => visibleCols[id] !== false
  const visibleCount = allColumns.filter(c => isColVisible(c.id)).length

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(searchInput)
      setPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [searchInput])

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true)
    try {
      const url = `/api/seleksi-mitra?page=${page}&pageSize=${pageSize}&query=${encodeURIComponent(debouncedQuery)}&kecamatan=${encodeURIComponent(kecamatanFilter === 'Semua' ? '' : kecamatanFilter)}&statusRoster=${encodeURIComponent(rosterFilter === 'Semua' ? '' : rosterFilter)}&bidang=${encodeURIComponent(bidangFilter === 'Semua' ? '' : bidangFilter)}&_t=${Date.now()}`
      const res = await fetch(url, { cache: 'no-store' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      const rows: SeleksiMitraRecord[] = Array.isArray(json.data) ? json.data : []
      setItems(rows)
      setTotal(typeof json.total === 'number' ? json.total : rows.length)
      setTotalPages(typeof json.totalPages === 'number' ? json.totalPages : 1)
      if (json.summary) setSummary(json.summary)
      if (Array.isArray(json.kecamatanList)) setKecamatanList(json.kecamatanList)
      if (Array.isArray(json.statusRosterList)) setRosterList(json.statusRosterList)
    } catch (err) {
      console.error('Failed to load seleksi_mitra:', err)
    } finally {
      if (showSpinner) setLoading(false)
    }
  }, [page, pageSize, debouncedQuery, kecamatanFilter, rosterFilter, bidangFilter])

  useEffect(() => {
    loadData(true)
  }, [loadData])

  async function toggleField(
    item: SeleksiMitraRecord,
    field: 'sosial' | 'produksi' | 'distribusi' | 'neraca' | 'epss' | 'plsUmum'
  ) {
    const updated: SeleksiMitraRecord = { ...item, [field]: !item[field] }
    setItems(prev => prev.map(r => (r.no === item.no ? updated : r)))
    setSavingNo(item.no)

    try {
      const res = await fetch('/api/seleksi-mitra', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          no: item.no,
          nik: item.nik,
          sosial: updated.sosial,
          produksi: updated.produksi,
          distribusi: updated.distribusi,
          neraca: updated.neraca,
          epss: updated.epss,
          plsUmum: updated.plsUmum,
        }),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok) {
        setItems(prev => prev.map(r => (r.no === item.no ? item : r)))
        window.alert(json?.error || 'Gagal menyimpan pilihan seleksi mitra.')
        return
      }
      if (json?.item) {
        setItems(prev => prev.map(r => (r.no === item.no ? json.item : r)))
      }
      const wasAnySelected = item.sosial || item.produksi || item.distribusi || item.neraca || item.epss || item.plsUmum
      const isAnySelected = updated.sosial || updated.produksi || updated.distribusi || updated.neraca || updated.epss || updated.plsUmum
      setSummary(prev => ({
        ...prev,
        uniqueSelected: Math.max(0, prev.uniqueSelected + (wasAnySelected === isAnySelected ? 0 : isAnySelected ? 1 : -1)),
        [field]: prev[field] + (updated[field] ? 1 : -1),
      }))
      setToast(`Checklist ${item.namaLengkap} diperbarui`)
      setTimeout(() => setToast(''), 2200)
    } catch (err) {
      setItems(prev => prev.map(r => (r.no === item.no ? item : r)))
      console.error('Toggle seleksi mitra error:', err)
      window.alert('Terjadi kesalahan saat menyimpan pilihan mitra.')
    } finally {
      setSavingNo(null)
    }
  }

  function downloadMitraTemplate() {
    const headers = [
      'nama_lengkap',
      'nik',
      'provinsi',
      'kabupaten_kota',
      'kecamatan',
      'desa_kelurahan',
      'detail_alamat',
      'email',
      'no_telepon',
      'status_roster',
      'status_undangan',
      'status_akun',
      'provenance_transfer',
      'alasan_permintaan',
    ]
    const sample = [
      'Budi Santoso',
      '3523011205920001',
      'JAWA TIMUR',
      'TUBAN',
      'BANCAR',
      'BULU MEDURO',
      'Jl. Raya Pantura Km 45',
      'budi@example.com',
      '081234567890',
      'Terdaftar',
      'Diundang',
      'Aktif',
      'SOBAT BPS',
      'Berpengalaman pendataan BPS',
    ]
    const csvContent = `${headers.join(',')}\n${sample.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')}\n`
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'template_import_seleksi_mitra.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleCsvChange(e: React.ChangeEvent<HTMLInputElement>) {
    setImportError('')
    const file = e.target.files?.[0]
    if (!file) return
    setImportFileName(file.name)
    const reader = new FileReader()
    reader.onload = ev => {
      try {
        const parsed = parseCsv(String(ev.target?.result || ''))
        if (!parsed.rows || parsed.rows.length === 0) {
          setImportError('File CSV kosong atau tidak memiliki baris data yang valid.')
          setImportRows([])
          setImportHeaders([])
          return
        }
        setImportRows(parsed.rows)
        setImportHeaders(parsed.headers)
      } catch {
        setImportError('Gagal membaca file CSV.')
      }
    }
    reader.readAsText(file)
  }

  async function executeCsvImport() {
    if (importRows.length === 0) return
    setImportLoading(true)
    setImportError('')
    const totalRows = importRows.length
    setImportProgress({ done: 0, total: totalRows })
    const batchSize = 250
    let totalImported = 0

    try {
      const confirmedBy = currentUser?.name || currentUser?.username || 'Petugas'
      for (let i = 0; i < totalRows; i += batchSize) {
        const chunk = importRows.slice(i, i + batchSize)
        const res = await fetch('/api/seleksi-mitra', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'import', rows: chunk, confirmedBy, loginRole: currentUser?.role || '' }),
        })
        const json = await res.json().catch(() => null)
        if (!res.ok) throw new Error(json?.error || 'Gagal mengimpor CSV')
        totalImported += json?.importedCount || 0
        setImportProgress({ done: Math.min(i + chunk.length, totalRows), total: totalRows })
      }
      setImportOpen(false)
      setImportRows([])
      await loadData(true)
      setToast(`Berhasil mengimpor ${totalImported} data mitra`)
      setTimeout(() => setToast(''), 3000)
    } catch (err: any) {
      setImportError(err?.message || 'Terjadi kesalahan saat mengimpor CSV.')
    } finally {
      setImportLoading(false)
      setImportProgress(null)
    }
  }

  const checklistCols: Array<{ key: 'sosial' | 'produksi' | 'distribusi' | 'neraca' | 'epss' | 'plsUmum'; label: string }> = [
    { key: 'sosial', label: 'Sosial' },
    { key: 'produksi', label: 'Produksi' },
    { key: 'distribusi', label: 'Distribusi' },
    { key: 'neraca', label: 'Neraca' },
    { key: 'epss', label: 'EPSS' },
    { key: 'plsUmum', label: 'PLS/Umum' },
  ]

  const isAdmin = String(currentUser?.role || '').toLowerCase().includes('admin')

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow blue">SELEKSI MITRA 2027</p>
          <h1>Seleksi Mitra</h1>
          <p className="muted">Daftar pendaftaran mitra dari tabel <code>seleksi_mitra</code>. Centang bidang penugasan (Sosial, Produksi, Distribusi, Neraca, EPSS, PLS/Umum) pada setiap baris.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {isAdmin && (
            <>
              <button className="outline" onClick={downloadMitraTemplate}>
                <Download style={{ width: 15, height: 15 }} /> Template CSV
              </button>
              <button
                className="primary"
                onClick={() => {
                  setImportError('')
                  setImportRows([])
                  setImportFileName('')
                  setImportHeaders([])
                  setImportOpen(true)
                }}
              >
                <Upload style={{ width: 15, height: 15 }} /> Import CSV
              </button>
            </>
          )}
          <button className="outline" onClick={() => loadData(true)} disabled={loading}>
            <RotateCw className={loading ? 'spin' : ''} style={{ width: 15, height: 15 }} /> Muat Ulang
          </button>
        </div>
      </div>

      {toast && (
        <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 10, background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
          <CheckCircle2 style={{ width: 16, height: 16 }} /> {toast}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: 10, marginBottom: 16 }}>
        <div className="panel" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Total Mitra</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{summary.totalAll}</div>
        </div>
        <div className="panel" style={{ padding: '12px 14px', borderColor: '#bae6fd', background: '#f0f9ff' }}>
          <div style={{ fontSize: 12, color: '#0369a1', fontWeight: 600 }}>Mitra Unik Selected</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#0369a1', marginTop: 4 }}>{summary.uniqueSelected}</div>
        </div>
        <div className="panel" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: 12, color: '#0284c7', fontWeight: 600 }}>Sosial</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#0284c7', marginTop: 4 }}>{summary.sosial}</div>
        </div>
        <div className="panel" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>Produksi</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#059669', marginTop: 4 }}>{summary.produksi}</div>
        </div>
        <div className="panel" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: 12, color: '#d97706', fontWeight: 600 }}>Distribusi</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#d97706', marginTop: 4 }}>{summary.distribusi}</div>
        </div>
        <div className="panel" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: 12, color: '#7c3aed', fontWeight: 600 }}>Neraca</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#7c3aed', marginTop: 4 }}>{summary.neraca}</div>
        </div>
        <div className="panel" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: 12, color: '#db2777', fontWeight: 600 }}>EPSS</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#db2777', marginTop: 4 }}>{summary.epss}</div>
        </div>
        <div className="panel" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: 12, color: '#475569', fontWeight: 600 }}>PLS / Umum</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#475569', marginTop: 4 }}>{summary.plsUmum}</div>
        </div>
      </div>

      <section className="panel table-panel">
        <div className="table-toolbar" style={{ flexWrap: 'wrap', gap: 8 }}>
          <div className="search-box" style={{ flex: '1 1 240px' }}>
            <Search />
            <input
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              placeholder="Cari nama lengkap, NIK, kecamatan, desa, email, no telepon..."
            />
          </div>
          <select value={kecamatanFilter} onChange={e => { setKecamatanFilter(e.target.value); setPage(1) }}>
            <option value="Semua">Semua Kecamatan</option>
            {kecamatanList.map(k => <option key={k} value={k}>{k}</option>)}
          </select>
          <select value={rosterFilter} onChange={e => { setRosterFilter(e.target.value); setPage(1) }}>
            <option value="Semua">Semua Status Roster</option>
            {rosterList.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <select value={bidangFilter} onChange={e => { setBidangFilter(e.target.value); setPage(1) }}>
            <option value="Semua">Semua Bidang</option>
            <option value="sosial">Sosial</option>
            <option value="produksi">Produksi</option>
            <option value="distribusi">Distribusi</option>
            <option value="neraca">Neraca</option>
            <option value="epss">EPSS</option>
            <option value="pls_umum">PLS / Umum</option>
          </select>
          <select value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1) }}>
            <option value={10}>10 / hal</option>
            <option value={20}>20 / hal</option>
            <option value={50}>50 / hal</option>
            <option value={100}>100 / hal</option>
          </select>
          <div style={{ position: 'relative' }} onClick={e => e.stopPropagation()}>
            <button
              type="button"
              className="outline"
              onClick={() => setColMenuOpen(o => !o)}
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Eye style={{ width: 15, height: 15 }} /> Pilih Kolom ({visibleCount}/{allColumns.length})
              <ChevronDown style={{ width: 14, height: 14 }} />
            </button>
            {colMenuOpen && (
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 'calc(100% + 6px)',
                  width: 260,
                  maxHeight: 360,
                  overflowY: 'auto',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: 10,
                  boxShadow: '0 10px 25px rgba(15, 23, 42, 0.14)',
                  padding: 10,
                  zIndex: 40,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', gap: 6, paddingBottom: 6, borderBottom: '1px solid #e2e8f0' }}>
                  <button
                    type="button"
                    className="outline"
                    style={{ flex: 1, fontSize: 11, padding: '4px 6px' }}
                    onClick={() => {
                      const next: Record<string, boolean> = {}
                      allColumns.forEach(c => { next[c.id] = true })
                      setVisibleCols(next)
                    }}
                  >
                    Semua
                  </button>
                  <button
                    type="button"
                    className="outline"
                    style={{ flex: 1, fontSize: 11, padding: '4px 6px' }}
                    onClick={() => {
                      const compact = new Set(['namaLengkap', 'nik', 'sosial', 'produksi', 'distribusi', 'neraca', 'epss', 'plsUmum', 'kecamatan', 'desaKelurahan'])
                      const next: Record<string, boolean> = {}
                      allColumns.forEach(c => { next[c.id] = compact.has(c.id) })
                      setVisibleCols(next)
                    }}
                  >
                    Ringkas
                  </button>
                </div>
                {allColumns.map(col => (
                  <label
                    key={col.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 12.5,
                      color: '#1e293b',
                      cursor: 'pointer',
                      padding: '2px 4px',
                      borderRadius: 4,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isColVisible(col.id)}
                      onChange={() =>
                        setVisibleCols(prev => ({ ...prev, [col.id]: !(prev[col.id] !== false) }))
                      }
                      style={{ accentColor: '#0284c7' }}
                    />
                    <span>{col.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="table-scroll" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, whiteSpace: 'nowrap' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                <th style={{ padding: '10px 10px', color: '#475569' }}>No</th>
                {isColVisible('namaLengkap') && <th style={{ padding: '10px 10px', color: '#475569' }}>nama_lengkap</th>}
                {isColVisible('nik') && <th style={{ padding: '10px 10px', color: '#475569' }}>nik</th>}
                {isColVisible('sosial') && <th style={{ padding: '10px 10px', color: '#0369a1', background: '#f0f9ff', textAlign: 'center' }}>Sosial</th>}
                {isColVisible('produksi') && <th style={{ padding: '10px 10px', color: '#0369a1', background: '#f0f9ff', textAlign: 'center' }}>Produksi</th>}
                {isColVisible('distribusi') && <th style={{ padding: '10px 10px', color: '#0369a1', background: '#f0f9ff', textAlign: 'center' }}>Distribusi</th>}
                {isColVisible('neraca') && <th style={{ padding: '10px 10px', color: '#0369a1', background: '#f0f9ff', textAlign: 'center' }}>Neraca</th>}
                {isColVisible('epss') && <th style={{ padding: '10px 10px', color: '#0369a1', background: '#f0f9ff', textAlign: 'center' }}>EPSS</th>}
                {isColVisible('plsUmum') && <th style={{ padding: '10px 10px', color: '#0369a1', background: '#f0f9ff', textAlign: 'center' }}>PLS/Umum</th>}
                {isColVisible('kecamatan') && <th style={{ padding: '10px 10px', color: '#475569' }}>kecamatan</th>}
                {isColVisible('desaKelurahan') && <th style={{ padding: '10px 10px', color: '#475569' }}>desa_kelurahan</th>}
                {isColVisible('provinsi') && <th style={{ padding: '10px 10px', color: '#475569' }}>provinsi</th>}
                {isColVisible('kabupatenKota') && <th style={{ padding: '10px 10px', color: '#475569' }}>kabupaten_kota</th>}
                {isColVisible('detailAlamat') && <th style={{ padding: '10px 10px', color: '#475569' }}>detail_alamat</th>}
                {isColVisible('email') && <th style={{ padding: '10px 10px', color: '#475569' }}>email</th>}
                {isColVisible('noTelepon') && <th style={{ padding: '10px 10px', color: '#475569' }}>no_telepon</th>}
                {isColVisible('statusRoster') && <th style={{ padding: '10px 10px', color: '#475569' }}>status_roster</th>}
                {isColVisible('statusUndangan') && <th style={{ padding: '10px 10px', color: '#475569' }}>status_undangan</th>}
                {isColVisible('statusAkun') && <th style={{ padding: '10px 10px', color: '#475569' }}>status_akun</th>}
                {isColVisible('provenanceTransfer') && <th style={{ padding: '10px 10px', color: '#475569' }}>provenance_transfer</th>}
                {isColVisible('alasanPermintaan') && <th style={{ padding: '10px 10px', color: '#475569' }}>alasan_permintaan</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={visibleCount + 1} style={{ padding: 32, textAlign: 'center', color: '#64748b' }}>
                    Memuat data Seleksi Mitra...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={visibleCount + 1} style={{ padding: 32, textAlign: 'center', color: '#64748b' }}>
                    Tidak ada data pada tabel <code>seleksi_mitra</code>.
                  </td>
                </tr>
              ) : (
                items.map((item, idx) => {
                  const rowNo = (page - 1) * pageSize + idx + 1
                  const anyChecked = item.sosial || item.produksi || item.distribusi || item.neraca || item.epss || item.plsUmum
                  return (
                    <tr
                      key={`${item.no}-${item.nik}`}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        background: anyChecked ? '#f8fffc' : '#ffffff',
                      }}
                    >
                      <td style={{ padding: '8px 10px', color: '#64748b' }}>{rowNo}</td>
                      {isColVisible('namaLengkap') && <td style={{ padding: '8px 10px', fontWeight: 700, color: '#0f172a' }}>{item.namaLengkap}</td>}
                      {isColVisible('nik') && <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>{item.nik}</td>}
                      {checklistCols.filter(c => isColVisible(c.key)).map(c => (
                        <td key={c.key} style={{ padding: '8px 10px', textAlign: 'center', background: '#f8fcff' }}>
                          <input
                            type="checkbox"
                            checked={item[c.key]}
                            disabled={savingNo === item.no}
                            onChange={() => toggleField(item, c.key)}
                            aria-label={`${c.label} - ${item.namaLengkap}`}
                            style={{ width: 17, height: 17, cursor: 'pointer', accentColor: '#0284c7' }}
                          />
                        </td>
                      ))}
                      {isColVisible('kecamatan') && <td style={{ padding: '8px 10px' }}>{item.kecamatan}</td>}
                      {isColVisible('desaKelurahan') && <td style={{ padding: '8px 10px' }}>{item.desaKelurahan}</td>}
                      {isColVisible('provinsi') && <td style={{ padding: '8px 10px' }}>{item.provinsi}</td>}
                      {isColVisible('kabupatenKota') && <td style={{ padding: '8px 10px' }}>{item.kabupatenKota}</td>}
                      {isColVisible('detailAlamat') && <td style={{ padding: '8px 10px', maxWidth: 220, whiteSpace: 'normal' }}>{item.detailAlamat}</td>}
                      {isColVisible('email') && <td style={{ padding: '8px 10px' }}>{item.email}</td>}
                      {isColVisible('noTelepon') && <td style={{ padding: '8px 10px', fontFamily: 'monospace' }}>{item.noTelepon}</td>}
                      {isColVisible('statusRoster') && <td style={{ padding: '8px 10px' }}>{item.statusRoster}</td>}
                      {isColVisible('statusUndangan') && <td style={{ padding: '8px 10px' }}>{item.statusUndangan}</td>}
                      {isColVisible('statusAkun') && <td style={{ padding: '8px 10px' }}>{item.statusAkun}</td>}
                      {isColVisible('provenanceTransfer') && <td style={{ padding: '8px 10px' }}>{item.provenanceTransfer}</td>}
                      {isColVisible('alasanPermintaan') && <td style={{ padding: '8px 10px', maxWidth: 220, whiteSpace: 'normal' }}>{item.alasanPermintaan}</td>}
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer" style={{ flexWrap: 'wrap', gap: 10 }}>
          <span>
            Menampilkan {items.length} dari {total} mitra (Halaman {page} dari {totalPages})
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="outline" disabled={page <= 1 || loading} onClick={() => setPage(p => Math.max(1, p - 1))}>
              Sebelumnya
            </button>
            <button className="outline" disabled={page >= totalPages || loading} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>
              Berikutnya
            </button>
          </div>
        </div>
      </section>

      {importOpen && (
        <div className="modal-backdrop" onClick={() => !importLoading && setImportOpen(false)}>
          <div className="user-modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <p className="eyebrow blue">IMPORT DATA CSV</p>
                <h2>Import ke Tabel seleksi_mitra</h2>
              </div>
              <button className="close-modal" disabled={importLoading} onClick={() => setImportOpen(false)}>
                <X />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                Unggah file CSV sesuai template: <code>nama_lengkap, nik, provinsi, kabupaten_kota, kecamatan, desa_kelurahan, detail_alamat, email, no_telepon, status_roster, status_undangan, status_akun, provenance_transfer, alasan_permintaan</code>.
              </p>
              <input
                type="file"
                accept=".csv,text/csv"
                disabled={importLoading}
                onChange={handleCsvChange}
                style={{ padding: 10, border: '1px dashed #94a3b8', borderRadius: 8, background: '#f8fafc', fontSize: 13 }}
              />
              {importError && (
                <div style={{ padding: '10px 12px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 13 }}>
                  {importError}
                </div>
              )}
              {importRows.length > 0 && (
                <div style={{ padding: '12px', borderRadius: 8, background: '#f0f9ff', border: '1px solid #bae6fd', fontSize: 13, color: '#0c4a6e' }}>
                  <div><strong>File:</strong> {importFileName}</div>
                  <div><strong>Jumlah baris:</strong> {importRows.length} baris</div>
                  <div style={{ marginTop: 4, fontSize: 12, color: '#0369a1' }}>
                    <strong>Kolom ({importHeaders.length}):</strong> {importHeaders.slice(0, 8).join(', ')}{importHeaders.length > 8 ? ', ...' : ''}
                  </div>
                </div>
              )}
              {importProgress && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600 }}>
                    <span>Mengimpor...</span>
                    <span>{importProgress.done} / {importProgress.total}</span>
                  </div>
                  <div style={{ width: '100%', height: 8, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
                    <div style={{ width: `${Math.round((importProgress.done / Math.max(1, importProgress.total)) * 100)}%`, height: '100%', background: '#0284c7' }} />
                  </div>
                </div>
              )}
            </div>
            <div className="modal-actions" style={{ marginTop: 16 }}>
              <button className="outline" disabled={importLoading} onClick={() => setImportOpen(false)}>Batal</button>
              <button className="primary" disabled={importLoading || importRows.length === 0} onClick={executeCsvImport}>
                {importLoading ? 'Mengimpor...' : `Impor ${importRows.length || ''} Data`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default App
