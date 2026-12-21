import { Pool } from 'pg'
import { pool as mainPool } from './index'

let tableEnsured = false
let boolColumnsMode: 'boolean' | 'text' = 'boolean'

export async function getMitraDb(): Promise<{ pool: Pool; isBooleanCols: boolean } | null> {
  if (!process.env.DATABASE_URL) {
    return null
  }

  if (!tableEnsured) {
    try {
      await mainPool.query(`
        CREATE TABLE IF NOT EXISTS seleksi_mitra (
          no SERIAL PRIMARY KEY,
          nama_lengkap VARCHAR(255),
          nik TEXT,
          provinsi VARCHAR(100),
          kabupaten_kota VARCHAR(100),
          kecamatan VARCHAR(100),
          desa_kelurahan VARCHAR(100),
          detail_alamat TEXT,
          email VARCHAR(255),
          no_telepon VARCHAR(25),
          status_roster VARCHAR(50),
          status_undangan VARCHAR(50),
          status_akun VARCHAR(50),
          provenance_transfer VARCHAR(100),
          alasan_permintaan TEXT,
          sosial BOOLEAN DEFAULT FALSE,
          produksi BOOLEAN DEFAULT FALSE,
          distribusi BOOLEAN DEFAULT FALSE,
          neraca BOOLEAN DEFAULT FALSE,
          epss BOOLEAN DEFAULT FALSE,
          pls_umum BOOLEAN DEFAULT FALSE
        )
      `)

      await mainPool.query(`
        DO $$
        DECLARE
          c RECORD;
          idx RECORD;
        BEGIN
          FOR c IN
            SELECT conname
            FROM pg_constraint
            WHERE conrelid = 'seleksi_mitra'::regclass
              AND contype = 'u'
              AND pg_get_constraintdef(oid) ILIKE '%(nik)%'
          LOOP
            EXECUTE format('ALTER TABLE seleksi_mitra DROP CONSTRAINT IF EXISTS %I', c.conname);
          END LOOP;

          FOR idx IN
            SELECT indexname
            FROM pg_indexes
            WHERE tablename = 'seleksi_mitra'
              AND indexdef ILIKE '%UNIQUE%'
              AND indexdef ILIKE '%(nik)%'
          LOOP
            EXECUTE format('DROP INDEX IF EXISTS %I', idx.indexname);
          END LOOP;
        END $$;
      `).catch(() => null)

      const colRes = await mainPool.query(`
        SELECT data_type
        FROM information_schema.columns
        WHERE table_name = 'seleksi_mitra' AND column_name = 'sosial'
        LIMIT 1
      `)
      const dt = String(colRes.rows[0]?.data_type || '').toLowerCase()
      boolColumnsMode = dt === 'boolean' ? 'boolean' : 'text'
      tableEnsured = true
    } catch (err) {
      console.error('ensure seleksi_mitra error:', err)
    }
  }

  return { pool: mainPool, isBooleanCols: boolColumnsMode === 'boolean' }
}

export const initialSeedMitra = [
  {
    no: 1,
    nama_lengkap: 'Budi Santoso',
    nik: '3523011205920001',
    provinsi: 'JAWA TIMUR',
    kabupaten_kota: 'TUBAN',
    kecamatan: 'BANCAR',
    desa_kelurahan: 'BULU MEDURO',
    detail_alamat: 'Jl. Raya Pantura Km 45 RT 02 RW 01',
    email: 'budi.santoso@example.com',
    no_telepon: '081234567890',
    status_roster: 'Terdaftar',
    status_undangan: 'Diundang',
    status_akun: 'Aktif',
    provenance_transfer: 'SOBAT BPS',
    alasan_permintaan: 'Berpengalaman survei sosial dan ekonomi',
    sosial: true,
    produksi: false,
    distribusi: true,
    neraca: false,
    epss: false,
    pls_umum: false,
  },
  {
    no: 2,
    nama_lengkap: 'Siti Aminah',
    nik: '3523025508950002',
    provinsi: 'JAWA TIMUR',
    kabupaten_kota: 'TUBAN',
    kecamatan: 'TAMBAKBOYO',
    desa_kelurahan: 'PABEYAN',
    detail_alamat: 'Dusun Krajan RT 04 RW 02',
    email: 'siti.aminah@example.com',
    no_telepon: '085612349876',
    status_roster: 'Calon Mitra',
    status_undangan: 'Belum Diundang',
    status_akun: 'Aktif',
    provenance_transfer: 'Pendaftaran Baru',
    alasan_permintaan: 'Siap bertugas pendataan lapangan',
    sosial: false,
    produksi: true,
    distribusi: false,
    neraca: false,
    epss: true,
    pls_umum: false,
  },
]
