// store ของชั้นขอบเขตการปกครอง (admin-boundary) — เมนูสั่งผ่าน store, layer วาดตาม
import { LEVELS, boundaryDataset, createBoundaryStore } from "admin-boundary";

// ต้องตรงกับ server/auth/utils/boundaryTiles.js
const BOUNDARY_TILES_URL = "/api/boundary-tiles";
export const BOUNDARY_GLYPHS_URL = "/api/boundary-fonts/{fontstack}/{range}.pbf";

// ซูม MapLibre (= Leaflet − 1) ให้ตำบลขึ้นตั้งแต่ Leaflet 11 (default 14 ซึ่งสูงกว่าที่ซูมไปสถานี)
// tile มีเส้นตำบลตั้งแต่ z10 จึงต่ำกว่านั้นไม่ได้
const STYLE_OVERRIDES = {
  Province: { labelMaxzoom: 8 },
  Amphoe: { minzoom: 7, labelMinzoom: 8, labelMaxzoom: 11 },
  Tambon: { minzoom: 10, labelMinzoom: 11 },
};

export const boundaryStore = createBoundaryStore({
  styles: STYLE_OVERRIDES,
  persist: { key: "gistda-eddy:boundary" },
});

// ป้ายแสดงตามซูมเสมอ — ล้างค่าที่จำไว้จากเวอร์ชันก่อน
for (const level of LEVELS) boundaryStore.setLevelLabels(level, true);

export const adminBoundaryDataset = boundaryDataset({ tiles: BOUNDARY_TILES_URL });

// สวิตช์เปิด/ปิดทั้งชั้น (ปิด = ไม่โหลด maplibre-gl และไม่ขอ tile)
const ENABLED_KEY = "gistda-eddy:boundary-enabled";

export function readBoundaryEnabled() {
  try {
    return localStorage.getItem(ENABLED_KEY) === "true";
  } catch {
    return false;
  }
}

export function writeBoundaryEnabled(enabled) {
  try {
    localStorage.setItem(ENABLED_KEY, String(enabled));
  } catch {
    // private mode: ไม่จำค่า
  }
}
