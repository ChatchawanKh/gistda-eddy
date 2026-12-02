// ชั้นขอบเขตการปกครอง: MapLibre ซ้อนเป็น layer ของ Leaflet (โหลด lazy เพราะ maplibre-gl ใหญ่)
// maplibre-gl 6 หา worker เองไม่เจอหลัง Vite build (เส้นไม่ขึ้นเงียบ ๆ) จึงส่ง ?url ให้ setWorkerUrl
import { useMap } from "react-leaflet";
import { setWorkerUrl } from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";
import { useLeafletBoundary } from "admin-boundary/react";

setWorkerUrl(maplibreWorkerUrl);

import {
  BOUNDARY_GLYPHS_URL,
  adminBoundaryDataset,
  boundaryStore,
} from "../utils/boundaryStore";

// bindLeaflet ใช้แค่ L.maplibreGL — ส่ง factory ของ plugin ตรง ๆ ไม่ต้องพึ่ง window.L
const BINDING_OPTIONS = {
  L: { maplibreGL },
  dataset: adminBoundaryDataset,
  glyphs: BOUNDARY_GLYPHS_URL,
};

export default function AdminBoundaryLayer() {
  const map = useMap();
  useLeafletBoundary(map, BINDING_OPTIONS, boundaryStore);
  return null;
}
