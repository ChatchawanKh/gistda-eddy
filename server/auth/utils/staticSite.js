// เสิร์ฟ dist/ จาก Express เดียวกับ API (เมื่อตั้ง STATIC_DIR) — origin เดียวกัน cookie SameSite=Strict จึงใช้ได้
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

  // /assets มี hash ในชื่อ -> cache ยาว; ไม่พบต้อง 404 (ไม่ตกไป index.html)
  app.use('/assets', express.static(join(root, 'assets'), {
    immutable: true,
    maxAge: '1y',
    fallthrough: false,
  }));

  app.use(express.static(root, { index: false, maxAge: '1h' }));

  // SPA fallback — index.html ห้าม cache
  app.get(/^(?!\/api(\/|$)).*/, (req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.sendFile(indexHtml);
  });

  app.use('/assets', (err, req, res, next) => {
    if (err.status === 404) return res.status(404).type('text/plain').send('Not found');
    next(err);
  });
}
