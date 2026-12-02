// หาตัวแปรลม และคำนวณข้อมูล wind rose

// Datastream.properties.eddypro_column
export const WIND_SPEED_COLUMN = "wind_speed";
export const WIND_DIRECTION_COLUMN = "wind_dir";

// แม่นกว่าจับคำในชื่อ เพราะเป็น key คงที่จากไฟล์ EddyPro
export function findDatastreamByEddyproColumn(datastreams, column) {
  return datastreams.find((ds) => ds.properties?.eddypro_column === column);
}

// สำรองสำหรับสถานีที่ไม่มี eddypro_column — จับคำในชื่อ (ไม่สนตัวพิมพ์)
export function findDatastreamByKeywords(datastreams, keywords) {
  const norm = (s) => (s || "").toLowerCase();
  return datastreams.find((ds) => {
    const name = norm(ds.ObservedProperty?.name || ds.name);
    return keywords.some((k) => name.includes(k.toLowerCase()));
  });
}

export const WIND_SPEED_KEYWORDS = [
  "wind speed",
  "windspeed",
  "wind_speed",
  "ความเร็วลม",
];

export const WIND_DIRECTION_KEYWORDS = [
  "wind direction",
  "wind dir",
  "wind_direction",
  "ทิศทางลม",
  "ทิศลม",
];

// 16 ทิศ ตามเข็มนาฬิกาจากทิศเหนือ
export const COMPASS_SECTORS = [
  "N", "NNE", "NE", "ENE",
  "E", "ESE", "SE", "SSE",
  "S", "SSW", "SW", "WSW",
  "W", "WNW", "NW", "NNW",
];

function degToSectorIndex(deg) {
  const normalized = ((deg % 360) + 360) % 360;
  return Math.round(normalized / 22.5) % 16;
}

function binIndexFor(speed, edges) {
  for (let i = 0; i < edges.length; i++) {
    if (speed < edges[i]) return i;
  }
  return edges.length;
}

// จับคู่ความเร็ว+ทิศทางลมด้วยเวลาที่ใกล้ที่สุด (เวลาของสองตัวแปรไม่ตรงกันเป๊ะ)
// tolerance = ครึ่งหนึ่งของ median interval ที่ห่างกว่า (จำกัด 5 นาที–3 ชม.)
// คืน % ต่อช่อง [speedBin][sector] สำหรับ polar stacked column
function medianInterval(series) {
  if (series.length < 2) return null;
  const diffs = [];
  for (let i = 1; i < series.length; i += 1) diffs.push(series[i].t - series[i - 1].t);
  diffs.sort((a, b) => a - b);
  return diffs[Math.floor(diffs.length / 2)];
}

const MIN_TOLERANCE_MS = 5 * 60 * 1000;
const MAX_TOLERANCE_MS = 3 * 60 * 60 * 1000;

function toSortedTimeSeries(rows) {
  return rows
    .map((r) => ({ t: new Date(r.phenomenonTime).getTime(), v: r.result }))
    .filter((r) => Number.isFinite(r.t) && r.v !== undefined && r.v !== null)
    .sort((a, b) => a.t - b.t);
}

export function buildWindRoseMatrix(speedRows, directionRows, speedBinEdges) {
  const speedSeries = toSortedTimeSeries(speedRows);
  const dirSeries = toSortedTimeSeries(directionRows);
  const matrix = Array.from({ length: speedBinEdges.length + 1 }, () => Array(16).fill(0));
  let matched = 0;

  if (!speedSeries.length || !dirSeries.length) return null;

  const speedInterval = medianInterval(speedSeries);
  const dirInterval = medianInterval(dirSeries);
  const baseInterval = Math.max(speedInterval || 0, dirInterval || 0);
  const tolerance = Math.min(
    MAX_TOLERANCE_MS,
    Math.max(MIN_TOLERANCE_MS, baseInterval ? baseInterval / 2 : MIN_TOLERANCE_MS)
  );

  let dirIdx = 0;
  speedSeries.forEach(({ t, v }) => {
    // two-pointer: ทั้งสองชุดเรียงเวลาแล้ว เลื่อนไปข้างหน้าอย่างเดียว
    while (
      dirIdx < dirSeries.length - 1 &&
      Math.abs(dirSeries[dirIdx + 1].t - t) <= Math.abs(dirSeries[dirIdx].t - t)
    ) {
      dirIdx += 1;
    }
    const closest = dirSeries[dirIdx];
    if (Math.abs(closest.t - t) > tolerance) return;

    const sector = degToSectorIndex(Number(closest.v));
    const bin = binIndexFor(Number(v), speedBinEdges);
    matrix[bin][sector] += 1;
    matched += 1;
  });

  if (matched === 0) return null;

  return {
    matched,
    percentages: matrix.map((bin) => bin.map((count) => (count / matched) * 100)),
  };
}

// แบ่งความเร็วเป็น 5 ช่วงเท่ากันจากค่าสูงสุด (คืน 4 ขอบเขต)
export function computeSpeedBinEdges(speedRows) {
  const values = speedRows.map((r) => Number(r.result)).filter((v) => Number.isFinite(v));
  const max = values.length ? Math.max(...values) : 0;
  const step = max > 0 ? max / 5 : 1;
  return [1, 2, 3, 4].map((i) => Math.round(step * i * 10) / 10);
}

export function speedBinLabel(index, edges, unit) {
  const u = unit ? ` ${unit}` : "";
  if (index === 0) return `< ${edges[0]}${u}`;
  if (index === edges.length) return `≥ ${edges[edges.length - 1]}${u}`;
  return `${edges[index - 1]}–${edges[index]}${u}`;
}
