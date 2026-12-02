import { Pool } from "pg";

const globalForPg = globalThis as unknown as {
  pgPool?: Pool;
  tablesReady?: Promise<void>;
};

function getConnectionString(): string {
  const url =
    process.env.DATABASE_URL_POOLED ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.PRISMA_DATABASE_URL;

  if (!url) {
    throw new Error(
      "Veritabanı bağlantı adresi (DATABASE_URL) tanımlı değil."
    );
  }
  return url;
}

export function getPool(): Pool {
  if (!globalForPg.pgPool) {
    globalForPg.pgPool = new Pool({
      connectionString: getConnectionString(),
      ssl: { rejectUnauthorized: false },
      max: 10,
    });
  }
  return globalForPg.pgPool;
}

export async function ensureTables(): Promise<void> {
  if (!globalForPg.tablesReady) {
    globalForPg.tablesReady = (async () => {
      const pool = getPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS kullanicilar (
          id TEXT PRIMARY KEY,
          ad_soyad TEXT NOT NULL,
          eposta TEXT UNIQUE NOT NULL,
          sifre_hash TEXT NOT NULL,
          olusturma_tarihi TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS sorular (
          id TEXT PRIMARY KEY,
          kullanici_id TEXT NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
          soru TEXT NOT NULL,
          secenekler JSONB NOT NULL,
          dogru_cevap TEXT NOT NULL,
          aciklama TEXT NOT NULL,
          zorluk TEXT NOT NULL,
          belgedeki_yeri TEXT NOT NULL,
          konu_etiketi TEXT NOT NULL DEFAULT 'Genel',
          sinif_seviyesi TEXT NOT NULL DEFAULT '',
          olusturma_tarihi TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_sorular_kullanici_id
        ON sorular (kullanici_id);
      `);
    })().catch((err) => {
      globalForPg.tablesReady = undefined;
      throw err;
    });
  }
  return globalForPg.tablesReady;
}
