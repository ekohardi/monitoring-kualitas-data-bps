import { pool } from './index'

export const initialSeedKbli = [
  {
    assignment_id: 'TBN-00124',
    nama_usaha: 'Warung Sumber Rejeki',
    nama_di_prelist: 'Warung Sumber Rejeki',
    kbli_akhir: '47111',
    kategori: 'Perdagangan',
    kategori_2025: 'Perdagangan Eceran',
    keg_utama: 'Penjualan sembako, beras, minyak goreng, dan kebutuhan pokok harian',
    status: 'Selesai Dicek',
    assignment_status_alias: 'Aktif',
    level_3_full_code: 'G.47',
    level_3_name: 'Perdagangan Eceran',
    level_4_full_code: '471',
    level_4_name: 'Perdagangan Eceran di Toko',
    level_6_full_code: '47111',
    level_6_name: 'Perdagangan Eceran Berbagai Barang yang Utamanya Makanan di Toko',
    index1: 'Negatif',
    link_fasih: 'https://fasih.bps.go.id/survey/TBN-00124',
    keterangan: 'Perlu konfirmasi omzet dan sinkronisasi data',
    perbaikan_kbli: '47111',
  },
  {
    assignment_id: 'TBN-00125',
    nama_usaha: 'Bengkel Maju Jaya',
    nama_di_prelist: 'Bengkel Maju Jaya',
    kbli_akhir: '45201',
    kategori: 'Jasa',
    kategori_2025: 'Jasa Reparasi',
    keg_utama: 'Reparasi dan pemeliharaan sepeda motor roda dua serta ganti oli',
    status: 'Perlu Konfirmasi',
    assignment_status_alias: 'Aktif',
    level_3_full_code: 'S.95',
    level_3_name: 'Reparasi Komputer & Keperluan Pribadi',
    level_4_full_code: '452',
    level_4_name: 'Reparasi Kendaraan Bermotor',
    level_6_full_code: '45201',
    level_6_name: 'Reparasi Mesin dan Kendaraan Bermotor Roda Dua',
    index1: 'Positif',
    link_fasih: 'https://fasih.bps.go.id/survey/TBN-00125',
    keterangan: 'KBLI sudah sesuai bengkel motor',
    perbaikan_kbli: '45201',
  },
  {
    assignment_id: 'TBN-00126',
    nama_usaha: 'Toko Berkah',
    nama_di_prelist: 'Toko Berkah',
    kbli_akhir: '47112',
    kategori: 'Perdagangan',
    kategori_2025: 'Perdagangan Eceran',
    keg_utama: 'Minimarket kelontong dan penjualan barang konsumsi sehari-hari',
    status: 'Belum Dicek',
    assignment_status_alias: 'Aktif',
    level_3_full_code: 'G.47',
    level_3_name: 'Perdagangan Eceran',
    level_4_full_code: '471',
    level_4_name: 'Perdagangan Eceran',
    level_6_full_code: '47112',
    level_6_name: 'Minimarket dan Toko Kelontong Modern',
    index1: 'Positif',
    link_fasih: 'https://fasih.bps.go.id/survey/TBN-00126',
    keterangan: 'Kelontong modern minimarket',
    perbaikan_kbli: '47112',
  },
  {
    assignment_id: 'TBN-00127',
    nama_usaha: 'Roti Bu Tini',
    nama_di_prelist: 'Roti Bu Tini',
    kbli_akhir: '10710',
    kategori: 'Industri',
    kategori_2025: 'Industri Pengolahan',
    keg_utama: 'Produksi aneka roti manis, kue basah, dan jajanan pasar',
    status: 'Selesai Dicek',
    assignment_status_alias: 'Aktif',
    level_3_full_code: 'C.10',
    level_3_name: 'Industri Makanan',
    level_4_full_code: '107',
    level_4_name: 'Industri Makanan Lainnya',
    level_6_full_code: '10710',
    level_6_name: 'Industri Produk Roti dan Kue',
    index1: 'Positif',
    link_fasih: 'https://fasih.bps.go.id/survey/TBN-00127',
    keterangan: 'Industri roti dan kue basah skala mikro',
    perbaikan_kbli: '10710',
  },
  {
    assignment_id: 'TBN-00128',
    nama_usaha: 'RM Ikan Bakar Tuban',
    nama_di_prelist: 'RM Ikan Bakar Tuban',
    kbli_akhir: '56101',
    kategori: 'Akomodasi & Makan Minum',
    kategori_2025: 'Penyediaan Makan Minum',
    keg_utama: 'Rumah makan tradisional olahan ikan laut dan aneka seafood',
    status: 'Perlu Konfirmasi',
    assignment_status_alias: 'Aktif',
    level_3_full_code: 'I.56',
    level_3_name: 'Penyediaan Makanan dan Minuman',
    level_4_full_code: '561',
    level_4_name: 'Restoran dan Rumah Makan',
    level_6_full_code: '56101',
    level_6_name: 'Restoran dan Rumah Makan Tradisional Pesisir',
    index1: 'Negatif',
    link_fasih: 'https://fasih.bps.go.id/survey/TBN-00128',
    keterangan: 'Perlu verifikasi pengeluaran bahan baku',
    perbaikan_kbli: '56101',
  },
  {
    assignment_id: 'TBN-00129',
    nama_usaha: 'Batik Tulis Tenun Gedog',
    nama_di_prelist: 'Batik Tulis Tenun Gedog',
    kbli_akhir: '13121',
    kategori: 'Industri',
    kategori_2025: 'Industri Pengolahan',
    keg_utama: 'Pembuatan kain tenun gedog dan batik tulis khas Tuban',
    status: 'Selesai Dicek',
    assignment_status_alias: 'Aktif',
    level_3_full_code: 'C.13',
    level_3_name: 'Industri Tekstil',
    level_4_full_code: '131',
    level_4_name: 'Industri Pemintalan & Pertenunan',
    level_6_full_code: '13121',
    level_6_name: 'Industri Pertenunan Kain dan Batik Tradisional',
    index1: 'Positif',
    link_fasih: 'https://fasih.bps.go.id/survey/TBN-00129',
    keterangan: 'Pengrajin tenun gedog dan batik tulis',
    perbaikan_kbli: '13121',
  }
]

export const initialSeedNtb = [
  {
    assignment_id: 'TBN-00124',
    nama_principal: 'Warung Sumber Rejeki',
    kategori: 'Perdagangan',
    kbli_akhir: '47111',
    tahun_operasi: 2024,
    catatan: 'Omzet belum terisi lengkap di form Fasih, perlu konfirmasi ulang',
    r27a_omzet: '0',
    r26c_biaya_pembelian: '0',
    r26b_biaya_produksi: '0',
    r26d_biaya_operasional: '0',
    nilai_tambah: '0',
    level_2_full_code: '52',
    level_6_full_code: '5260101001',
    link_fasih: 'https://fasih.bps.go.id/survey/TBN-00124',
    source_file: 'ntb_2025.csv',
    source_folder: 'Tuban/01',
  },
  {
    assignment_id: 'TBN-00125',
    nama_principal: 'Bengkel Maju Jaya',
    kategori: 'Jasa',
    kbli_akhir: '45201',
    tahun_operasi: 2023,
    catatan: 'Perlu konfirmasi rincian biaya pembelian spare part roda dua',
    r27a_omzet: '12.000.000',
    r26c_biaya_pembelian: '4.500.000',
    r26b_biaya_produksi: '1.800.000',
    r26d_biaya_operasional: '2.100.000',
    nilai_tambah: '3.600.000',
    level_2_full_code: '52',
    level_6_full_code: '5260101002',
    link_fasih: 'https://fasih.bps.go.id/survey/TBN-00125',
    source_file: 'ntb_2025.csv',
    source_folder: 'Tuban/01',
  },
  {
    assignment_id: 'TBN-00126',
    nama_principal: 'Toko Berkah',
    kategori: 'Perdagangan',
    kbli_akhir: '47112',
    tahun_operasi: 2024,
    catatan: 'Data penjualan dan pengeluaran lengkap sesuai pembukuan',
    r27a_omzet: '8.600.000',
    r26c_biaya_pembelian: '2.100.000',
    r26b_biaya_produksi: '900.000',
    r26d_biaya_operasional: '1.100.000',
    nilai_tambah: '4.400.000',
    level_2_full_code: '52',
    level_6_full_code: '5260101003',
    link_fasih: 'https://fasih.bps.go.id/survey/TBN-00126',
    source_file: 'ntb_2025.csv',
    source_folder: 'Tuban/02',
  },
  {
    assignment_id: 'TBN-00127',
    nama_principal: 'Roti Bu Tini',
    kategori: 'Industri',
    kbli_akhir: '10710',
    tahun_operasi: 2022,
    catatan: 'NTB normal dan konsisten dengan kapasitas produksi harian',
    r27a_omzet: '24.500.000',
    r26c_biaya_pembelian: '11.000.000',
    r26b_biaya_produksi: '3.200.000',
    r26d_biaya_operasional: '2.800.000',
    nilai_tambah: '7.500.000',
    level_2_full_code: '52',
    level_6_full_code: '5260101004',
    link_fasih: 'https://fasih.bps.go.id/survey/TBN-00127',
    source_file: 'ntb_2025.csv',
    source_folder: 'Tuban/02',
  },
  {
    assignment_id: 'TBN-00128',
    nama_principal: 'RM Ikan Bakar Tuban',
    kategori: 'Akomodasi & Makan Minum',
    kbli_akhir: '56101',
    tahun_operasi: 2021,
    catatan: 'Biaya pembelian ikan dan bumbu laut melebihi estimasi omzet',
    r27a_omzet: '18.000.000',
    r26c_biaya_pembelian: '14.200.000',
    r26b_biaya_produksi: '2.100.000',
    r26d_biaya_operasional: '2.500.000',
    nilai_tambah: '-800.000',
    level_2_full_code: '52',
    level_6_full_code: '5260101005',
    link_fasih: 'https://fasih.bps.go.id/survey/TBN-00128',
    source_file: 'ntb_2025.csv',
    source_folder: 'Tuban/03',
  },
  {
    assignment_id: 'TBN-00129',
    nama_principal: 'Batik Tulis Tenun Gedog',
    kategori: 'Industri',
    kbli_akhir: '13121',
    tahun_operasi: 2023,
    catatan: 'Biaya pembelian benang dan pewarna alami sebanding dengan nilai tambah',
    r27a_omzet: '16.000.000',
    r26c_biaya_pembelian: '5.800.000',
    r26b_biaya_produksi: '2.400.000',
    r26d_biaya_operasional: '1.600.000',
    nilai_tambah: '6.200.000',
    level_2_full_code: '52',
    level_6_full_code: '5260101006',
    link_fasih: 'https://fasih.bps.go.id/survey/TBN-00129',
    source_file: 'ntb_2025.csv',
    source_folder: 'Tuban/03',
  }
]

export const initialSeedKonfirmasiKbli = [
  {
    assignment_id: 'TBN-00124',
    index1: 'IDX-001',
    nama_usaha: 'Warung Sumber Rejeki',
    nama_komersial: 'Sumber Rejeki',
    kode_provinsi: '35',
    kode_kab_kota: '23',
    kategori_asal: 'G',
    kbli_isian_petugas: '47111',
    judul_kbli_asal: 'Perdagangan Eceran Berbagai Barang di Supermarket/Minimarket',
    jenis_error: 'Ketidaksesuaian KBLI',
    keterangan_error: 'Usaha merupakan warung kelontong tradisional, bukan minimarket modern',
    kegiatan_utama: 'Penjualan sembako, beras, minyak goreng, dan kebutuhan pokok harian',
    produk: 'Beras, minyak goreng, gula, mie instan',
    saran_1_genai: '47112',
    judul_saran_1_genai: 'Perdagangan Eceran Berbagai Macam Barang yang Utamanya Makanan, Minuman atau Tembakau Bukan di Minimarket/Supermarket',
    saran_2_genai: '47219',
    saran_3_genai: '47249',
    flag_genai: 'PERLU_KONFIRMASI',
    status_verifikasi: 'Belum Diverifikasi',
    kode_kbli_menurut_kab_kota: '',
    user_name: 'Dwi Santoso',
  },
  {
    assignment_id: 'TBN-00125',
    index1: 'IDX-002',
    nama_usaha: 'Bengkel Maju Jaya',
    nama_komersial: 'Bengkel Maju Jaya Motor',
    kode_provinsi: '35',
    kode_kab_kota: '23',
    kategori_asal: 'G',
    kbli_isian_petugas: '45201',
    judul_kbli_asal: 'Reparasi Mobil',
    jenis_error: 'Salah Kategori Kendaraan',
    keterangan_error: 'Kegiatan utama adalah servis sepeda motor, bukan mobil',
    kegiatan_utama: 'Reparasi dan pemeliharaan sepeda motor roda dua serta ganti oli',
    produk: 'Jasa servis motor, ganti oli, tambal ban',
    saran_1_genai: '45407',
    judul_saran_1_genai: 'Reparasi dan Perawatan Sepeda Motor',
    saran_2_genai: '45406',
    saran_3_genai: '45201',
    flag_genai: 'PERLU_KONFIRMASI',
    status_verifikasi: 'Belum Diverifikasi',
    kode_kbli_menurut_kab_kota: '',
    user_name: 'Dwi Santoso',
  },
  {
    assignment_id: 'TBN-00128',
    index1: 'IDX-003',
    nama_usaha: 'RM Ikan Bakar Tuban',
    nama_komersial: 'Ikan Bakar Tuban',
    kode_provinsi: '35',
    kode_kab_kota: '23',
    kategori_asal: 'I',
    kbli_isian_petugas: '56101',
    judul_kbli_asal: 'Restoran',
    jenis_error: 'Skala Usaha',
    keterangan_error: 'Lebih sesuai rumah/warung makan tradisional',
    kegiatan_utama: 'Rumah makan tradisional olahan ikan laut dan aneka seafood',
    produk: 'Ikan bakar, cumi goreng, sambal terasi',
    saran_1_genai: '56102',
    judul_saran_1_genai: 'Rumah/Warung Makan',
    saran_2_genai: '56101',
    saran_3_genai: '56103',
    flag_genai: 'SESUAI_SARAN',
    status_verifikasi: 'Sudah Diverifikasi',
    kode_kbli_menurut_kab_kota: '56102',
  },
]

export const initialSeedTenagaKerja = [
  {
    assignment_id: 'TBN-TK-001',
    code_identity: '3523010001',
    kec: 'Bancar',
    desa: 'Bulu Meduro',
    kategori: 'G',
    kbli_akhir: '47111',
    nama_usaha: 'Warung Sumber Rejeki',
    skala_usaha: 'Mikro',
    tahun_operasi: '2020',
    tk_laki: 2,
    tk_pr: 3,
    total_tk_jkn: 5,
    tk_laki_konfirm: null,
    tk_pr_konfirm: null,
    total_tk_konfirm: null,
    pendapatan: '15000000',
    gaji: '4500000',
    username: 'dwi.santoso',
    status: 'Belum Dicek',
    confirmed_by: '',
    confirmed_at: '',
  },
  {
    assignment_id: 'TBN-TK-002',
    code_identity: '3523020014',
    kec: 'Tambakboyo',
    desa: 'Pabeyan',
    kategori: 'C',
    kbli_akhir: '10710',
    nama_usaha: 'Roti Bu Tini',
    skala_usaha: 'Kecil',
    tahun_operasi: '2018',
    tk_laki: 4,
    tk_pr: 6,
    total_tk_jkn: 10,
    tk_laki_konfirm: 4,
    tk_pr_konfirm: 7,
    total_tk_konfirm: 11,
    pendapatan: '42000000',
    gaji: '16500000',
    username: 'admin',
    status: 'Sudah Dicek',
    confirmed_by: 'Admin Rina',
    confirmed_at: '10 Des 2026, 09:15',
  },
]

// Ensures PostgreSQL tables, columns, and seed exist in database
export async function ensureTables() {
  if (!process.env.DATABASE_URL) return

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS kbli_checks (
        id SERIAL PRIMARY KEY,
        assignment_id TEXT,
        level_3_full_code TEXT,
        level_3_name TEXT,
        level_4_full_code TEXT,
        level_4_name TEXT,
        level_6_full_code TEXT,
        level_6_name TEXT,
        assignment_status_alias TEXT,
        status TEXT,
        nama_di_prelist TEXT,
        nama_usaha TEXT,
        kategori TEXT,
        kategori_2025 TEXT,
        kbli_akhir TEXT,
        keg_utama TEXT,
        index1 TEXT,
        link_fasih TEXT
      );

      CREATE TABLE IF NOT EXISTS negative_ntb_checks (
        id SERIAL PRIMARY KEY,
        assignment_id TEXT,
        level_2_full_code TEXT,
        level_6_full_code TEXT,
        nama_principal TEXT,
        kategori TEXT,
        kbli_akhir TEXT,
        tahun_operasi INTEGER,
        catatan TEXT,
        r27a_omzet TEXT,
        r26c_biaya_pembelian TEXT,
        r26b_biaya_produksi TEXT,
        r26d_biaya_operasional TEXT,
        nilai_tambah TEXT,
        link_fasih TEXT,
        source_file TEXT,
        source_folder TEXT
      );

      CREATE TABLE IF NOT EXISTS assignment_checks (
        assignment_id TEXT PRIMARY KEY,
        check_kbli BOOLEAN DEFAULT FALSE,
        check_ntb BOOLEAN DEFAULT FALSE,
        check_kewajaran BOOLEAN DEFAULT FALSE,
        checked_by TEXT,
        checked_at TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS assignment_id TEXT;
      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS link_fasih TEXT;
      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS nama_usaha TEXT;
      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS nama_di_prelist TEXT;
      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS kbli_akhir TEXT;
      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS kategori TEXT;
      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS kategori_2025 TEXT;
      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS keg_utama TEXT;
      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS status TEXT;
      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS keterangan TEXT;
      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS perbaikan_kbli TEXT;
      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS check_kbli BOOLEAN DEFAULT FALSE;
      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS check_ntb BOOLEAN DEFAULT FALSE;
      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS check_kewajaran BOOLEAN DEFAULT FALSE;
      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS checked_by TEXT;
      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS checked_at TEXT;

      ALTER TABLE assignment_checks ADD COLUMN IF NOT EXISTS check_kbli BOOLEAN DEFAULT FALSE;
      ALTER TABLE assignment_checks ADD COLUMN IF NOT EXISTS check_ntb BOOLEAN DEFAULT FALSE;
      ALTER TABLE assignment_checks ADD COLUMN IF NOT EXISTS check_kewajaran BOOLEAN DEFAULT FALSE;
      ALTER TABLE assignment_checks ADD COLUMN IF NOT EXISTS checked_by TEXT;
      ALTER TABLE assignment_checks ADD COLUMN IF NOT EXISTS checked_at TEXT;

      ALTER TABLE negative_ntb_checks ADD COLUMN IF NOT EXISTS assignment_id TEXT;
      ALTER TABLE negative_ntb_checks ADD COLUMN IF NOT EXISTS link_fasih TEXT;
      ALTER TABLE negative_ntb_checks ADD COLUMN IF NOT EXISTS nama_principal TEXT;
      ALTER TABLE negative_ntb_checks ADD COLUMN IF NOT EXISTS nama_di_prelist TEXT;
      ALTER TABLE negative_ntb_checks ADD COLUMN IF NOT EXISTS kategori TEXT;
      ALTER TABLE negative_ntb_checks ADD COLUMN IF NOT EXISTS kategori_2025 TEXT;
      ALTER TABLE negative_ntb_checks ADD COLUMN IF NOT EXISTS keg_utama TEXT;
      ALTER TABLE negative_ntb_checks ADD COLUMN IF NOT EXISTS nilai_tambah TEXT;
      ALTER TABLE negative_ntb_checks ADD COLUMN IF NOT EXISTS catatan TEXT;
      ALTER TABLE negative_ntb_checks ADD COLUMN IF NOT EXISTS keterangan TEXT;
      ALTER TABLE negative_ntb_checks ADD COLUMN IF NOT EXISTS perbaikan_kbli TEXT;

      ALTER TABLE kbli_checks ADD COLUMN IF NOT EXISTS user_id TEXT;
      ALTER TABLE negative_ntb_checks ADD COLUMN IF NOT EXISTS user_id TEXT;

      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'kbli_checks' AND column_name = 'user_id'
        ) THEN
          ALTER TABLE kbli_checks ALTER COLUMN user_id DROP NOT NULL;
        END IF;
        IF EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'negative_ntb_checks' AND column_name = 'user_id'
        ) THEN
          ALTER TABLE negative_ntb_checks ALTER COLUMN user_id DROP NOT NULL;
        END IF;
      END $$;

      ALTER TABLE kbli_checks DROP CONSTRAINT IF EXISTS kbli_checks_user_id_fkey;
      ALTER TABLE negative_ntb_checks DROP CONSTRAINT IF EXISTS negative_ntb_checks_user_id_fkey;

      CREATE TABLE IF NOT EXISTS activity_logs (
        id SERIAL PRIMARY KEY,
        user_initials TEXT,
        user_name TEXT,
        action_text TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS konfirmasi_kbli (
        id SERIAL PRIMARY KEY,
        assignment_id VARCHAR(100),
        index1 VARCHAR(100),
        nama_usaha TEXT,
        nama_komersial TEXT,
        kode_provinsi VARCHAR(10),
        kode_kab_kota VARCHAR(10),
        kategori_asal VARCHAR(20),
        kbli_isian_petugas VARCHAR(20),
        judul_kbli_asal TEXT,
        jenis_error VARCHAR(100),
        keterangan_error TEXT,
        kegiatan_utama TEXT,
        produk TEXT,
        saran_1_genai VARCHAR(20),
        judul_saran_1_genai TEXT,
        saran_2_genai VARCHAR(20),
        saran_3_genai VARCHAR(20),
        flag_genai VARCHAR(50),
        status_verifikasi VARCHAR(50),
        kode_kbli_menurut_kab_kota VARCHAR(20),
        user_name TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE konfirmasi_kbli ADD COLUMN IF NOT EXISTS user_name TEXT;

      CREATE INDEX IF NOT EXISTS idx_kbli_checks_assignment_id ON kbli_checks (assignment_id);
      CREATE INDEX IF NOT EXISTS idx_assignment_checks_aid ON assignment_checks (assignment_id);
      CREATE INDEX IF NOT EXISTS idx_konfirmasi_kbli_assignment_id ON konfirmasi_kbli (assignment_id);
      CREATE INDEX IF NOT EXISTS idx_konfirmasi_kbli_wilayah ON konfirmasi_kbli (kode_provinsi, kode_kab_kota);
      CREATE INDEX IF NOT EXISTS idx_konfirmasi_kbli_status ON konfirmasi_kbli (status_verifikasi);

      ALTER TABLE "user" ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'Aktif';
      ALTER TABLE "user" ADD COLUMN IF NOT EXISTS allowed_menus TEXT;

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
      );

      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS id SERIAL;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS tk_laki_konfirm INTEGER;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS tk_pr_konfirm INTEGER;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS total_tk_konfirm INTEGER;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS tk_dibayar INTEGER;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS tk_tdk_dibayar INTEGER;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS pendapatan TEXT;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS gaji TEXT;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS keg_utama TEXT;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS biaya_produksi NUMERIC(18, 2) DEFAULT 0;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS biaya_pembelian NUMERIC(18, 2) DEFAULT 0;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS operasional NUMERIC(18, 2) DEFAULT 0;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS non_operasional NUMERIC(18, 2) DEFAULT 0;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS total_pengeluaran NUMERIC(18, 2) DEFAULT 0;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS keterangan TEXT;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS catatan TEXT;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS username TEXT;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Belum Dicek';
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS confirmed_by TEXT;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS confirmed_at TEXT;
      ALTER TABLE konfirmasi_tenaga_kerja ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;

      CREATE INDEX IF NOT EXISTS idx_konfirmasi_tk_assignment_id ON konfirmasi_tenaga_kerja (assignment_id);
      CREATE INDEX IF NOT EXISTS idx_konfirmasi_tk_kec ON konfirmasi_tenaga_kerja (kec);
      CREATE INDEX IF NOT EXISTS idx_konfirmasi_tk_username ON konfirmasi_tenaga_kerja (username);
    `)

    try {
      await pool.query(`ALTER TABLE kbli_checks ALTER COLUMN user_id DROP NOT NULL`)
    } catch {
      // Column might not exist or already nullable
    }
    try {
      await pool.query(`ALTER TABLE negative_ntb_checks ALTER COLUMN user_id DROP NOT NULL`)
    } catch {
      // Column might not exist or already nullable
    }

    // Seed initial checks into assignment_checks if empty
    const checkCountRes = await pool.query(`SELECT COUNT(*) AS c FROM assignment_checks`).catch(() => ({ rows: [{ c: 0 }] }))
    const checkCount = parseInt(checkCountRes.rows[0]?.c || '0', 10)
    if (checkCount === 0) {
      const initialChecks = [
        { id: 'TBN-00124', k: true, n: false, w: false, by: 'Admin Rina', at: '30 Sep 2026, 09:42' },
        { id: 'TBN-00125', k: true, n: true, w: false, by: 'Dwi Santoso', at: '30 Sep 2026, 10:15' },
        { id: 'TBN-00126', k: false, n: false, w: false, by: '', at: '' },
        { id: 'TBN-00127', k: true, n: true, w: true, by: 'Eko Hardi', at: '01 Okt 2026, 14:20' },
        { id: 'TBN-00128', k: true, n: false, w: false, by: 'Dwi Santoso', at: '02 Okt 2026, 11:05' },
        { id: 'TBN-00129', k: true, n: true, w: true, by: 'Admin Rina', at: '03 Okt 2026, 16:30' },
      ]
      for (const ic of initialChecks) {
        await pool.query(`
          INSERT INTO assignment_checks (assignment_id, check_kbli, check_ntb, check_kewajaran, checked_by, checked_at)
          VALUES ($1, $2, $3, $4, $5, $6)
          ON CONFLICT (assignment_id) DO NOTHING
        `, [ic.id, ic.k, ic.n, ic.w, ic.by, ic.at]).catch(() => null)

        await pool.query(`
          UPDATE kbli_checks
          SET check_kbli = $2, check_ntb = $3, check_kewajaran = $4, checked_by = $5, checked_at = $6
          WHERE LOWER(TRIM(assignment_id)) = LOWER(TRIM($1))
        `, [ic.id, ic.k, ic.n, ic.w, ic.by, ic.at]).catch(() => null)
      }
    }

    // Check if tables are completely empty; if so, populate initial seed so database has live data
    const countRes = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM kbli_checks) AS kbli_count,
        (SELECT COUNT(*) FROM negative_ntb_checks) AS ntb_count
    `).catch(() => ({ rows: [{ kbli_count: 0, ntb_count: 0 }] }))

    const kbliCount = parseInt(countRes.rows[0]?.kbli_count || '0', 10)
    const ntbCount = parseInt(countRes.rows[0]?.ntb_count || '0', 10)

    if (kbliCount === 0) {
      for (const k of initialSeedKbli) {
        await pool.query(`
          INSERT INTO kbli_checks (
            assignment_id, nama_usaha, nama_di_prelist, kbli_akhir, kategori, kategori_2025,
            keg_utama, status, assignment_status_alias, level_3_full_code, level_3_name,
            level_4_full_code, level_4_name, level_6_full_code, level_6_name, index1, link_fasih,
            keterangan, perbaikan_kbli
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
        `, [
          k.assignment_id, k.nama_usaha, k.nama_di_prelist, k.kbli_akhir, k.kategori, k.kategori_2025,
          k.keg_utama, k.status, k.assignment_status_alias, k.level_3_full_code, k.level_3_name,
          k.level_4_full_code, k.level_4_name, k.level_6_full_code, k.level_6_name, k.index1, k.link_fasih,
          k.keterangan || '-', k.perbaikan_kbli || '-'
        ]).catch(() => null)
      }
    }

    if (ntbCount === 0) {
      for (const n of initialSeedNtb) {
        await pool.query(`
          INSERT INTO negative_ntb_checks (
            assignment_id, nama_principal, kategori, kbli_akhir, tahun_operasi, catatan,
            r27a_omzet, r26c_biaya_pembelian, r26b_biaya_produksi, r26d_biaya_operasional,
            nilai_tambah, level_2_full_code, level_6_full_code, link_fasih, source_file, source_folder
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
        `, [
          n.assignment_id, n.nama_principal, n.kategori, n.kbli_akhir, n.tahun_operasi, n.catatan,
          n.r27a_omzet, n.r26c_biaya_pembelian, n.r26b_biaya_produksi, n.r26d_biaya_operasional,
          n.nilai_tambah, n.level_2_full_code, n.level_6_full_code, n.link_fasih, n.source_file, n.source_folder
        ]).catch(() => null)
      }
    }

    const konfirmasiCountRes = await pool.query(`SELECT COUNT(*) AS c FROM konfirmasi_kbli`).catch(() => ({ rows: [{ c: 0 }] }))
    const konfirmasiCount = parseInt(konfirmasiCountRes.rows[0]?.c || '0', 10)
    if (konfirmasiCount === 0) {
      for (const item of initialSeedKonfirmasiKbli) {
        await pool.query(`
          INSERT INTO konfirmasi_kbli (
            assignment_id, index1, nama_usaha, nama_komersial, kode_provinsi, kode_kab_kota,
            kategori_asal, kbli_isian_petugas, judul_kbli_asal, jenis_error, keterangan_error,
            kegiatan_utama, produk, saran_1_genai, judul_saran_1_genai, saran_2_genai, saran_3_genai,
            flag_genai, status_verifikasi, kode_kbli_menurut_kab_kota, user_name
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
        `, [
          item.assignment_id, item.index1, item.nama_usaha, item.nama_komersial, item.kode_provinsi, item.kode_kab_kota,
          item.kategori_asal, item.kbli_isian_petugas, item.judul_kbli_asal, item.jenis_error, item.keterangan_error,
          item.kegiatan_utama, item.produk, item.saran_1_genai, item.judul_saran_1_genai, item.saran_2_genai, item.saran_3_genai,
          item.flag_genai, item.status_verifikasi, item.kode_kbli_menurut_kab_kota, (item as any).user_name || ''
        ]).catch(() => null)
      }
    }

    const tkCountRes = await pool.query(`SELECT COUNT(*) AS c FROM konfirmasi_tenaga_kerja`).catch(() => ({ rows: [{ c: 0 }] }))
    const tkCount = parseInt(tkCountRes.rows[0]?.c || '0', 10)
    if (tkCount === 0) {
      for (const tk of initialSeedTenagaKerja) {
        await pool.query(`
          INSERT INTO konfirmasi_tenaga_kerja (
            assignment_id, code_identity, kec, desa, kategori, kbli_akhir,
            nama_usaha, skala_usaha, tahun_operasi, tk_laki, tk_pr, total_tk_jkn,
            tk_laki_konfirm, tk_pr_konfirm, total_tk_konfirm, pendapatan, gaji, username, status, confirmed_by, confirmed_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
        `, [
          tk.assignment_id, tk.code_identity, tk.kec, tk.desa, tk.kategori, tk.kbli_akhir,
          tk.nama_usaha, tk.skala_usaha, tk.tahun_operasi, tk.tk_laki, tk.tk_pr, tk.total_tk_jkn,
          tk.tk_laki_konfirm, tk.tk_pr_konfirm, tk.total_tk_konfirm, (tk as any).pendapatan || '', (tk as any).gaji || '', (tk as any).username || '', tk.status, tk.confirmed_by, tk.confirmed_at
        ]).catch(() => null)
      }
    }
  } catch (err) {
    console.error('ensureTables error:', err)
  }
}
