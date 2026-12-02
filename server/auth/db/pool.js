import { readFileSync } from 'node:fs';
import pg from 'pg';

const { Pool } = pg;

// DB_SCHEMA (เช่น eddy) -> search_path ของทุก connection; public เป็นของ FROST
const schema = process.env.DB_SCHEMA?.trim();
if (schema && !/^[a-z_][a-z0-9_]*$/.test(schema)) {
  throw new Error(`[DB] DB_SCHEMA ไม่ถูกต้อง: "${schema}" (ใช้ได้เฉพาะ a-z, 0-9, _)`);
}

// DB_SSL: false (local, unix socket, Auth Proxy) | true | no-verify (public IP ตอน dev)
// DB_SSL_CA: ตรวจด้วย CA ของ instance (cert ไม่มีชื่อ host จึงข้ามการตรวจชื่อ)
function resolveSsl() {
  if (process.env.DB_SSL_CA) {
    return { ca: readFileSync(process.env.DB_SSL_CA, 'utf8'), checkServerIdentity: () => undefined };
  }
  if (process.env.DB_SSL === 'true') return { rejectUnauthorized: true };
  if (process.env.DB_SSL === 'no-verify') {
    console.warn('[DB] DB_SSL=no-verify: เข้ารหัสแต่ไม่ตรวจ cert — ห้ามใช้บน production');
    return { rejectUnauthorized: false };
  }
  return false;
}

// Cloud Run: DB_HOST=/cloudsql/<connection name>
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'gistda_eddy',
  ...(schema && { options: `-c search_path=${schema}` }),
  ssl: resolveSsl(),
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

// idle client หลุด: pool สร้างใหม่เอง ไม่ต้อง exit (exit จะล้ม request อื่นทั้ง instance)
pool.on('error', (err) => {
  console.error('[DB] Unexpected error on idle client:', err.message);
});

pool.on('connect', () => {
  console.log('[DB] PostgreSQL connected');
});

export default pool;
