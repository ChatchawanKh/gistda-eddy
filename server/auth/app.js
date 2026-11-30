// server/auth/app.js
// สร้าง Express app (ไม่ listen) — server.js เป็นคน listen ทั้งตอน dev และบน Cloud Run
// บน Cloud Run (ตั้ง STATIC_DIR) app นี้เสิร์ฟหน้าเว็บ dist/ ด้วย -> หน้าเว็บกับ /api อยู่ origin เดียวกัน
import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';

import validateEnv from './config/validateEnv.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import { createBoundaryMiddleware } from './utils/boundaryTiles.js';
import { mountStaticSite } from './utils/staticSite.js';
import pool from './db/pool.js';

validateEnv();

const app = express();

// รันหลัง reverse proxy -> ต้องตั้ง TRUST_PROXY ไม่งั้น req.ip จะเป็น IP ของ proxy
// และ rate limit จะนับผู้ใช้ทุกคนรวมเป็นคนเดียว
if (process.env.TRUST_PROXY) {
  const hops = Number(process.env.TRUST_PROXY);
  app.set('trust proxy', Number.isNaN(hops) ? process.env.TRUST_PROXY : hops);
}

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  credentials: true, // จำเป็นสำหรับส่ง httpOnly cookie (refreshToken)
}));
app.use(express.json());
app.use(cookieParser());

// ตรวจการเชื่อมต่อฐานข้อมูลด้วย — smoke test หลัง deploy ใช้ endpoint นี้ยืนยันว่า DB/secret ถูกต้อง
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', service: 'auth-api', db: 'ok' });
  } catch (err) {
    console.error('[Health] DB check failed:', err.message);
    res.status(503).json({ status: 'error', service: 'auth-api', db: 'error' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

// /api/boundary-tiles/{z}/{x}/{y} และ /api/boundary-fonts/... (ชั้นขอบเขตการปกครองบนแผนที่)
app.use(createBoundaryMiddleware());

// หน้าเว็บ (dist/) — เฉพาะเมื่อตั้ง STATIC_DIR (Cloud Run); ต้องอยู่ก่อน 404 handler
mountStaticSite(app);

// 404 handler
app.use((req, res) => res.status(404).json({ message: 'ไม่พบ endpoint ที่ร้องขอ' }));

// Global error handler — ต้องมี 4 args เพื่อให้ Express รู้ว่าเป็น error middleware
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[Unhandled Error]', err);
  res.status(500).json({ message: 'เกิดข้อผิดพลาดที่ไม่คาดคิดในระบบ' });
});

export default app;
