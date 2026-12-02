// แปลง K -> °C เพื่อแสดงผลเท่านั้น (ปุ่ม ⇄ บนการ์ดกราฟ) — รายงานยังเป็นค่าดิบ

export const TEMP_UNITS = { KELVIN: "K", CELSIUS: "C" };

const KELVIN_OFFSET = 273.15;

export function isKelvinUnit(unit) {
  return unit === "K";
}

function shouldConvertTemp(unit, tempUnit) {
  return isKelvinUnit(unit) && tempUnit === TEMP_UNITS.CELSIUS;
}

// ปัด 4 ตำแหน่งกัน floating-point noise
function kelvinToCelsius(value) {
  return Math.round((value - KELVIN_OFFSET) * 1e4) / 1e4;
}

export function convertTempValue(value, unit, tempUnit) {
  if (!shouldConvertTemp(unit, tempUnit)) return value;
  const n = Number(value);
  return value === null || value === undefined || !Number.isFinite(n)
    ? value
    : kelvinToCelsius(n);
}

export function displayTempUnit(unit, tempUnit) {
  return shouldConvertTemp(unit, tempUnit) ? "°C" : unit;
}

// คืน array เดิมถ้าไม่ต้องแปลง ให้ useMemo ปลายทางไม่คำนวณซ้ำ
export function convertTempRows(rows, unit, tempUnit) {
  if (!shouldConvertTemp(unit, tempUnit)) return rows;
  return (rows || []).map((r) => ({
    ...r,
    result: convertTempValue(r.result, unit, tempUnit),
  }));
}
