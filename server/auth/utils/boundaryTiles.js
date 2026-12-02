// vector tile ขอบเขตการปกครอง (admin-boundary) — ใช้ทั้ง vite.config.js และ app.js
// path ต้องตรงกับ src/pages/Dashboard/utils/boundaryStore.js
import { tileMiddleware } from 'admin-boundary/server';

const BOUNDARY_TILES_PATH = '/api/boundary-tiles';
const BOUNDARY_FONTS_PATH = '/api/boundary-fonts';

// preload=false: โหลดข้อมูล (~750 MB RAM) ตอนมีคนขอ tile ครั้งแรก ไม่ใช่ทุก cold start
export function createBoundaryMiddleware({ preload = false } = {}) {
  return tileMiddleware({
    path: BOUNDARY_TILES_PATH,
    fontsPath: BOUNDARY_FONTS_PATH,
    // cache ~150 MB; Cloud Run ใช้ /tmp (หายเมื่อ instance ถูกทิ้ง)
    boundary: { cacheDir: process.env.BOUNDARY_CACHE_DIR || '.cache/admin-boundary' },
    preload,
  });
}
