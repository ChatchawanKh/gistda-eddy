// server/auth/utils/staticSite.js
// เสิร์ฟหน้าเว็บ React ที่ build แล้ว (dist/) จาก Express ตัวเดียวกับ API — ใช้ตอนรันบน Cloud Run
// เปิดเมื่อตั้ง STATIC_DIR เท่านั้น (Dockerfile ตั้งให้) — dev ใช้ Vite, Vercel เสิร์ฟ static เอง
//
// หน้าเว็บกับ API อยู่ origin เดียวกัน -> refresh token cookie (SameSite=Strict) ใช้ได้
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import express from 'express';

export function mountStaticSite(app, dir = process.env.STATIC_DIR) {
  if (!dir) return;
  const root = resolve(dir);
  const indexHtml = join(root, 'index.html');
  if (!existsSync(indexHtml)) {
    throw new Error(`[Static] STATIC_DIR=${dir} แต่ไม่พบ ${indexHtml} (ยังไม่ได้ npm run build?)`);
  }

  // ไฟล์ใน /assets มี hash ในชื่อ -> cache ได้ยาว; ไฟล์ที่ไม่มีต้องได้ 404 จริง
  // (ถ้าตกไป index.html browser จะได้ HTML แทน JS แล้วหน้าขาว)
  app.use('/assets', express.static(join(root, 'assets'), {
    immutable: true,
    maxAge: '1y',
    fallthrough: false,
  }));

  // ไฟล์อื่นใน dist (favicon, robots.txt ฯลฯ) — index.html ห้าม cache เพื่อให้ได้ bundle ใหม่ทันทีหลัง deploy
  app.use(express.static(root, { index: false, maxAge: '1h' }));

  // SPA fallback: path ที่ไม่ใช่ /api และไม่ใช่ไฟล์ -> index.html ให้ react-router จัดการ
  app.get(/^(?!\/api(\/|$)).*/, (req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.sendFile(indexHtml);
  });

  // 404 ของ /assets (fallthrough: false) -> ตอบเป็นข้อความ ไม่ใช่ JSON error ของ API
  app.use('/assets', (err, req, res, next) => {
    if (err.status === 404) return res.status(404).type('text/plain').send('Not found');
    next(err);
  });
}
