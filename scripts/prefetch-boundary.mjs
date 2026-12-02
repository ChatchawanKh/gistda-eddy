// ดึงข้อมูลขอบเขตการปกครองจาก GISTDA ลง cache ตอน docker build (ใช้ใน Dockerfile)
// instance ใหม่บน Cloud Run จึงไม่ต้องดาวน์โหลด ~146 MB เอง (~23 วินาที) เหลือแค่สร้างเส้น
// GISTDA ล่มตอน build ไม่ทำให้ build fail — runtime จะดาวน์โหลดเองเหมือนเดิม
// ใช้: node scripts/prefetch-boundary.mjs <cacheDir>
import { mkdirSync } from 'node:fs';
import { createBoundaryTiles } from 'admin-boundary/server';

const cacheDir = process.argv[2];
if (!cacheDir) {
  console.error('usage: node scripts/prefetch-boundary.mjs <cacheDir>');
  process.exit(1);
}
mkdirSync(cacheDir, { recursive: true });

const started = Date.now();
try {
  const tile = await createBoundaryTiles({ cacheDir })(5, 25, 14);
  console.log(`[boundary] cache พร้อม (${tile?.length ?? 0} B tile) ใน ${((Date.now() - started) / 1000).toFixed(1)} วินาที`);
} catch (err) {
  console.warn(`[boundary] ดึงข้อมูลไม่สำเร็จ — runtime จะดาวน์โหลดเอง: ${err.message}`);
}
