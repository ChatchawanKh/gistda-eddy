// ชั้นขอบเขตการปกครอง: MapLibre ซ้อนเป็น layer ของ Leaflet (โหลด lazy เพราะ maplibre-gl ใหญ่)
// maplibre-gl 6 หา worker เองไม่เจอหลัง Vite build (เส้นไม่ขึ้นเงียบ ๆ) จึงส่ง ?url ให้ setWorkerUrl
import { useEffect, useState } from "react";
import { useMap } from "react-leaflet";
import { setWorkerUrl } from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";
import { useLeafletBoundary } from "admin-boundary/react";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";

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

// แสดงสถานะเฉพาะเมื่อโหลดนานกว่านี้ กันกระพริบตอนเลื่อนแผนที่ปกติ
const SHOW_LOADING_AFTER_MS = 800;

// instance ใหม่ของ server ต้องสร้างเส้นก่อนตอบ tile แรก (หลายวินาที) — บอกผู้ใช้ว่ากำลังโหลด
function useTilesLoading(glMap) {
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!glMap) return undefined;
    let timer = null;
    const start = () => {
      if (!timer) timer = setTimeout(() => setLoading(true), SHOW_LOADING_AFTER_MS);
    };
    const stop = () => {
      clearTimeout(timer);
      timer = null;
      setLoading(false);
    };
    glMap.on("dataloading", start);
    glMap.on("idle", stop);
    if (!glMap.areTilesLoaded()) start();
    return () => {
      glMap.off("dataloading", start);
      glMap.off("idle", stop);
      clearTimeout(timer);
    };
  }, [glMap]);
  return loading;
}

export default function AdminBoundaryLayer() {
  const map = useMap();
  const binding = useLeafletBoundary(map, BINDING_OPTIONS, boundaryStore);
  const loading = useTilesLoading(binding?.glMap);

  if (!loading) return null;
  return (
    <Box
      role="status"
      sx={{
        position: "absolute",
        bottom: 48, // เหนือ attribution ที่อาจขึ้น 2 บรรทัด
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 1000,
        pointerEvents: "none",
        display: "flex",
        alignItems: "center",
        gap: 1,
        px: 1.5,
        py: 0.75,
        borderRadius: 999,
        bgcolor: "background.paper",
        boxShadow: 2,
        fontSize: 12.5,
        color: "text.secondary",
        whiteSpace: "nowrap",
      }}
    >
      <CircularProgress size={14} thickness={5} />
      กำลังโหลดขอบเขตการปกครอง…
    </Box>
  );
}
