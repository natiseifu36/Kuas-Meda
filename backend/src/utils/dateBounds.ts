/** Parse YYYY-MM-DD into local calendar parts. */
export function parseDateString(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  return { y, m, d };
}

/** Local start/end of a calendar day (avoids UTC vs local mismatch). */
export function getDayBounds(dateStr: string) {
  const { y, m, d } = parseDateString(dateStr);
  return {
    startOfDay: new Date(y, m - 1, d, 0, 0, 0, 0),
    endOfDay: new Date(y, m - 1, d, 23, 59, 59, 999),
  };
}

/** Build slot start/end on a local calendar day at a given hour (0–23). */
export function slotAtLocalHour(dateStr: string, hour: number) {
  const { y, m, d } = parseDateString(dateStr);
  const startTime = new Date(y, m - 1, d, hour, 0, 0, 0);
  const endTime = new Date(y, m - 1, d, hour + 1, 0, 0, 0);
  return { startTime, endTime };
}

/** Hour stored on Field opening/closing (@db.Time via numberToHour). */
export function timeFieldHour(value: Date): number {
  return value.getUTCHours();
}
