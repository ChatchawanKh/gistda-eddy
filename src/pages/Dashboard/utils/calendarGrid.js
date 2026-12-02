// ตารางปฏิทิน 42 ช่องคงที่ (กันความสูงกระโดด) แบบ UTC เหมือน dateRangePresets
export function startOfMonthUTC(date) {
  const d = new Date(date);
  d.setUTCDate(1);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

export function addMonthsUTC(date, n) {
  const d = new Date(date);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d;
}

function addDaysUTC(date, n) {
  return new Date(date.getTime() + n * 24 * 60 * 60 * 1000);
}

export function isSameDayUTC(a, b) {
  if (!a || !b) return false;
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

// [{ date, inMonth, isAnchor }] เริ่มวันอาทิตย์
export function buildMonthGrid(monthDate, anchorDate) {
  const first = startOfMonthUTC(monthDate);
  const gridStart = addDaysUTC(first, -first.getUTCDay());
  const anchor = anchorDate ? new Date(anchorDate) : null;

  return Array.from({ length: 42 }, (_, i) => {
    const date = addDaysUTC(gridStart, i);
    return {
      date,
      inMonth: date.getUTCMonth() === first.getUTCMonth(),
      isAnchor: anchor ? isSameDayUTC(date, anchor) : false,
    };
  });
}
