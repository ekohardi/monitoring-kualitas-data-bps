import { boolean, integer, numeric, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  username: text('username').unique(),
  role: text('role').notNull().default('Petugas Lapangan'),
  bidang: text('bidang').default('Distribusi'),
  accountStatus: text('account_status').notNull().default('Aktif'),
  allowedMenus: text('allowed_menus'),
  createdAt: timestamp('createdAt').notNull(),
  updatedAt: timestamp('updatedAt').notNull(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull(),
  updatedAt: timestamp('updatedAt').notNull(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId').notNull().references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull(),
  updatedAt: timestamp('updatedAt').notNull(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt'),
  updatedAt: timestamp('updatedAt'),
})

export const kbliChecks = pgTable('kbli_checks', {
  id: integer('id').primaryKey(),
  userId: text('user_id'),
  assignmentId: text('assignment_id'),
  level3FullCode: text('level_3_full_code'),
  level3Name: text('level_3_name'),
  level4FullCode: text('level_4_full_code'),
  level4Name: text('level_4_name'),
  level6FullCode: text('level_6_full_code'),
  level6Name: text('level_6_name'),
  assignmentStatusAlias: text('assignment_status_alias'),
  status: text('status'),
  namaDiPrelist: text('nama_di_prelist'),
  namaUsaha: text('nama_usaha'),
  kategori: text('kategori'),
  kategori2025: text('kategori_2025'),
  kbliAkhir: text('kbli_akhir'),
  kegUtama: text('keg_utama'),
  index1: text('index1'),
  linkFasih: text('link_fasih'),
  keterangan: text('keterangan'),
  perbaikanKbli: text('perbaikan_kbli'),
  checkKbli: boolean('check_kbli').default(false),
  checkNtb: boolean('check_ntb').default(false),
  checkKewajaran: boolean('check_kewajaran').default(false),
  checkedBy: text('checked_by'),
  checkedAt: text('checked_at'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
})

export const negativeNtbChecks = pgTable('negative_ntb_checks', {
  id: integer('id').primaryKey(),
  userId: text('user_id'),
  assignmentId: text('assignment_id'),
  level2FullCode: text('level_2_full_code'),
  level6FullCode: text('level_6_full_code'),
  namaPrincipal: text('nama_principal'),
  namaDiPrelist: text('nama_di_prelist'),
  kategori: text('kategori'),
  kategori2025: text('kategori_2025'),
  kbliAkhir: text('kbli_akhir'),
  kegUtama: text('keg_utama'),
  tahunOperasi: integer('tahun_operasi'),
  catatan: text('catatan'),
  keterangan: text('keterangan'),
  perbaikanKbli: text('perbaikan_kbli'),
  r27aOmzet: text('r27a_omzet'),
  r26cBiayaPembelian: text('r26c_biaya_pembelian'),
  r26bBiayaProduksi: text('r26b_biaya_produksi'),
  r26dBiayaOperasional: text('r26d_biaya_operasional'),
  nilaiTambah: text('nilai_tambah'),
  linkFasih: text('link_fasih'),
  sourceFile: text('source_file'),
  sourceFolder: text('source_folder'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
})

export const assignmentChecks = pgTable('assignment_checks', {
  assignmentId: text('assignment_id').primaryKey(),
  checkKbli: boolean('check_kbli').default(false),
  checkNtb: boolean('check_ntb').default(false),
  checkKewajaran: boolean('check_kewajaran').default(false),
  checkedBy: text('checked_by'),
  checkedAt: text('checked_at'),
  updatedAt: timestamp('updated_at').defaultNow(),
})

export const activityLogs = pgTable('activity_logs', {
  id: integer('id').primaryKey(),
  userInitials: text('user_initials'),
  userName: text('user_name'),
  actionText: text('action_text'),
  createdAt: timestamp('created_at').defaultNow(),
})

export const konfirmasiKbli = pgTable('konfirmasi_kbli', {
  id: integer('id').primaryKey(),
  assignmentId: text('assignment_id'),
  index1: text('index1'),
  namaUsaha: text('nama_usaha'),
  namaKomersial: text('nama_komersial'),
  kodeProvinsi: text('kode_provinsi'),
  kodeKabKota: text('kode_kab_kota'),
  kategoriAsal: text('kategori_asal'),
  kbliIsianPetugas: text('kbli_isian_petugas'),
  judulKbliAsal: text('judul_kbli_asal'),
  jenisError: text('jenis_error'),
  keteranganError: text('keterangan_error'),
  kegiatanUtama: text('kegiatan_utama'),
  produk: text('produk'),
  saran1Genai: text('saran_1_genai'),
  judulSaran1Genai: text('judul_saran_1_genai'),
  saran2Genai: text('saran_2_genai'),
  saran3Genai: text('saran_3_genai'),
  flagGenai: text('flag_genai'),
  statusVerifikasi: text('status_verifikasi'),
  kodeKbliMenurutKabKota: text('kode_kbli_menurut_kab_kota'),
  userName: text('user_name'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const konfirmasiTenagaKerja = pgTable('konfirmasi_tenaga_kerja', {
  id: integer('id').primaryKey(),
  assignmentId: text('assignment_id'),
  codeIdentity: text('code_identity'),
  kec: text('kec'),
  desa: text('desa'),
  kategori: text('kategori'),
  kbliAkhir: text('kbli_akhir'),
  namaUsaha: text('nama_usaha'),
  skalaUsaha: text('skala_usaha'),
  tahunOperasi: text('tahun_operasi'),
  tkLaki: integer('tk_laki').default(0),
  tkPr: integer('tk_pr').default(0),
  totalTkJkn: integer('total_tk_jkn').default(0),
  tkLakiKonfirm: integer('tk_laki_konfirm'),
  tkPrKonfirm: integer('tk_pr_konfirm'),
  totalTkKonfirm: integer('total_tk_konfirm'),
  tkDibayar: integer('tk_dibayar'),
  tkTdkDibayar: integer('tk_tdk_dibayar'),
  pendapatan: text('pendapatan'),
  gaji: text('gaji'),
  kegUtama: text('keg_utama'),
  biayaProduksi: numeric('biaya_produksi', { precision: 18, scale: 2 }).default('0'),
  biayaPembelian: numeric('biaya_pembelian', { precision: 18, scale: 2 }).default('0'),
  operasional: numeric('operasional', { precision: 18, scale: 2 }).default('0'),
  nonOperasional: numeric('non_operasional', { precision: 18, scale: 2 }).default('0'),
  totalPengeluaran: numeric('total_pengeluaran', { precision: 18, scale: 2 }).default('0'),
  keterangan: text('keterangan'),
  catatan: text('catatan'),
  username: text('username'),
  status: text('status').default('Belum Dicek'),
  confirmedBy: text('confirmed_by'),
  confirmedAt: text('confirmed_at'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const managedUser = user
export type ManagedUser = typeof user.$inferSelect
export type KbliCheck = typeof kbliChecks.$inferSelect
export type NegativeNtbCheck = typeof negativeNtbChecks.$inferSelect
export type AssignmentCheck = typeof assignmentChecks.$inferSelect
export type ActivityLog = typeof activityLogs.$inferSelect
export type KonfirmasiKbli = typeof konfirmasiKbli.$inferSelect
export type KonfirmasiTenagaKerja = typeof konfirmasiTenagaKerja.$inferSelect
