export function flattenDatastreams(things) {
  return things.flatMap((t) =>
    (t.Datastreams || []).map((ds) => ({
      ...ds,
      thingId: t["@iot.id"],
      thingName: t.name,
    }))
  );
}

// "N นาที/ชั่วโมง/วันที่แล้ว"
export function timeAgoLabel(isoString) {
  if (!isoString) return "ไม่มีข้อมูล";
  const diffMs = Date.now() - new Date(isoString).getTime();
  const hours = diffMs / (1000 * 60 * 60);
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} นาทีที่แล้ว`;
  if (hours < 48) return `${Math.round(hours)} ชั่วโมงที่แล้ว`;
  return `${Math.round(hours / 24)} วันที่แล้ว`;
}

// |ค่า| < 1 ใช้เลขนัยสำคัญ 3 ตัว (เช่น CH4 flux) ไม่งั้นปัดเหลือ 0; ค่าอื่นทศนิยม 2 ตำแหน่ง
export function formatObservationValue(value) {
  const n = Number(value);
  if (value === null || value === undefined || !Number.isFinite(n)) {
    return value ?? "-";
  }
  if (n !== 0 && Math.abs(n) < 1) {
    return n.toLocaleString("th-TH", { maximumSignificantDigits: 3 });
  }
  return n.toLocaleString("th-TH", { maximumFractionDigits: 2 });
}

// ช่วงที่มีข้อมูลรวมทุก Datastream: { min, max } (Date) หรือ null
export function getDataTimeBounds(things) {
  let min = null;
  let max = null;
  (things || []).forEach((t) =>
    (t.Datastreams || []).forEach((ds) => {
      if (!ds.phenomenonTime) return;
      const [startStr, endStr = startStr] = String(ds.phenomenonTime).split("/");
      const start = new Date(startStr);
      const end = new Date(endStr);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return;
      if (!min || start < min) min = start;
      if (!max || end > max) max = end;
    }),
  );
  return min && max ? { min, max } : null;
}

export function hasObservationData(ds) {
  return Boolean(ds?.Observations?.[0]);
}
