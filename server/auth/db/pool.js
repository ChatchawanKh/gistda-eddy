
import { readFileSync } from 'node:fs';
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;

// DB_SCHEMA: schema ที่เก็บตารางของ backend (เช่น `eddy` ใน sensorthings_db ซึ่ง public เป็นของ FROST-Server)
// ตั้งเป็น search_path ของทุก connection -> โค้ดใช้ชื่อตารางแบบไม่ระบุ schema ได้เหมือนเดิม
// ไม่ตั้ง = ใช้ search_path ปกติของ server (public)
// หมายเหตุ: ใช้ startup parameter `options` ซึ่ง PgBouncer แบบ transaction mode ไม่รองรับ (ต่อ Cloud SQL ตรงไม่มีปัญหา)
const schema = process.env.DB_SCHEMA?.trim();
if (schema && !/^[a-z_][a-z0-9_]*$/.test(schema)) {
  throw new Error(`[DB] DB_SCHEMA ไม่ถูกต้อง: "${schema}" (ใช้ได้เฉพาะ a-z, 0-9, _)`);
}

// DB_SSL:
//   false/ไม่ตั้ง : ไม่ใช้ SSL (PostgreSQL บนเครื่อง, Cloud SQL ผ่าน unix socket บน Cloud Run/Auth Proxy)
//   true         : SSL + ตรวจ cert ด้วย CA สาธารณะ
//   no-verify    : SSL แต่ไม่ตรวจ cert — สำหรับ dev ที่ต่อ Cloud SQL ผ่าน public IP เท่านั้น
// DB_SSL_CA: path ไฟล์ server-ca.pem ของ Cloud SQL -> ตรวจ cert ด้วย CA นั้น
//   (cert ของ Cloud SQL ไม่มี IP ของ instance อยู่ในชื่อ จึงข้ามการตรวจชื่อ host —
//    CA เป็นของ instance นี้โดยเฉพาะ ตรวจ CA อย่างเดียวก็ยืนยันได้ว่าเป็น server จริง)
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

// Cloud Run: DB_HOST=/cloudsql/<connection name> (unix socket จาก --add-cloudsql-instances) — ดู cloudbuild.yaml
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'gistda_eddy',
  ...(schema && { options: `-c search_path=${schema}` }),
  ssl: resolveSsl(),
  max: 10,                     // จำนวน connection สูงสุดใน pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

// connection ที่ว่างอยู่หลุด (เช่น ECONNRESET, Cloud SQL maintenance) — pool ทิ้ง client ตัวนั้นและสร้างใหม่เองตอนใช้ครั้งถัดไป
// ไม่ exit process: ถ้า exit, Cloud Run instance ตายทั้งตัวและ request อื่นที่กำลังทำอยู่ล้มไปด้วย
pool.on('error', (err) => {
  console.error('[DB] Unexpected error on idle client:', err.message);
});

pool.on('connect', () => {
  console.log('[DB] PostgreSQL connected');
});

export default pool;
