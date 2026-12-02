// preset ช่วงวันที่ (UTC) — นับจากวันที่มีข้อมูลล่าสุด ไม่ใช่วันนี้ เพราะข้อมูลอาจเข้าช้า
export function startOfDayUTC(date) {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

export function endOfDayUTC(date) {
  const d = new Date(date);
  d.setUTCHours(23, 59, 59, 999);
  return d;
}

function daysBefore(date, n) {
  return new Date(date.getTime() - n * 24 * 60 * 60 * 1000);
}

// 2 วัน (ตาม FluxSuite) / 7 / 30 วัน — "ทั้งหมด" อยู่ใน DateRangePickerModern
export function buildDatePresets(anchorDate) {
  const anchor = anchorDate ? new Date(anchorDate) : new Date();
  const today = startOfDayUTC(anchor);
  const to = endOfDayUTC(anchor).toISOString();

  return [
    {
      key: "2d",
      label: "2 วันล่าสุด",
      range: { from: daysBefore(today, 1).toISOString(), to },
    },
    {
      key: "7d",
      label: "7 วันล่าสุด",
      range: { from: daysBefore(today, 6).toISOString(), to },
    },
    {
      key: "30d",
      label: "30 วันล่าสุด",
      range: { from: daysBefore(today, 29).toISOString(), to },
    },
  ];
}

export const DEFAULT_PRESET_KEY = "2d";

export function findPreset(anchorDate, key) {
  return buildDatePresets(anchorDate).find((p) => p.key === key);
}

const TOLERANCE_MS = 60 * 1000;

// ไม่ตรง preset ไหน = "กำหนดเอง"
export function matchPreset(presets, from, to) {
  if (!from || !to) return null;
  const match = presets.find(
    (p) =>
      Math.abs(new Date(p.range.from).getTime() - new Date(from).getTime()) < TOLERANCE_MS &&
      Math.abs(new Date(p.range.to).getTime() - new Date(to).getTime()) < TOLERANCE_MS
  );
  return match ? match.key : null;
}

export function formatRangeLabel(from, to) {
  if (!from || !to) return "เลือกช่วงเวลา";
  // แสดงแบบ UTC ไม่งั้น 23:59 UTC กลายเป็นวันถัดไปในเวลาไทย
  const opts = { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" };
  const fromLabel = new Date(from).toLocaleDateString("th-TH", opts);
  const toLabel = new Date(to).toLocaleDateString("th-TH", opts);
  return fromLabel === toLabel ? fromLabel : `${fromLabel} – ${toLabel}`;
}
