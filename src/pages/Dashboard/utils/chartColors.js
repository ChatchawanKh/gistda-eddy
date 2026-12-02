// สีประจำตัวแปร (คงที่ต่อ id) ให้แยกกราฟหลายใบออกจากกัน
const CHART_PALETTE = [
  "#2E7DD1", // ฟ้า
  "#E8874A", // ส้ม
  "#3EAE7E", // เขียว
  "#B15DCE", // ม่วง
  "#D9455F", // แดงกุหลาบ
  "#2FA6A0", // เขียวอมฟ้า (teal)
  "#C9A227", // เหลืองทอง
  "#6C7BD1", // น้ำเงินม่วง
  "#D68910", // น้ำตาลส้ม
  "#5B8C5A", // เขียวมะกอก
];

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function getChartColor(key, fallback) {
  if (key === undefined || key === null || key === "") {
    return fallback || CHART_PALETTE[0];
  }
  return CHART_PALETTE[hashString(String(key)) % CHART_PALETTE.length];
}
