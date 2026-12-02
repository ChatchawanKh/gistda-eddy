// Express app (server.js เป็นคน listen)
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

// หลัง reverse proxy ต้องตั้ง TRUST_PROXY ไม่งั้น rate limit นับทุกคนเป็น IP เดียว
if (process.env.TRUST_PROXY) {
  const hops = Number(process.env.TRUST_PROXY);
  app.set('trust proxy', Number.isNaN(hops) ? process.env.TRUST_PROXY : hops);
}

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  credentials: true, // ส่ง refreshToken cookie
}));
app.use(express.json());
app.use(cookieParser());

// ตรวจ DB ด้วย — startup probe และ smoke test ใช้ endpoint นี้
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

// tile ขอบเขตการปกครอง (/api/boundary-tiles, /api/boundary-fonts)
app.use(createBoundaryMiddleware());

// หน้าเว็บ dist/ (เมื่อตั้ง STATIC_DIR) — ต้องอยู่ก่อน 404 handler
mountStaticSite(app);

app.use((req, res) => res.status(404).json({ message: 'ไม่พบ endpoint ที่ร้องขอ' }));

// error handler ต้องมี 4 args
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[Unhandled Error]', err);
  res.status(500).json({ message: 'เกิดข้อผิดพลาดที่ไม่คาดคิดในระบบ' });
});

export default app;
