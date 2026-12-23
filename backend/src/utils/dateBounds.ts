const ETHIOPIA_UTC_OFFSET_HOURS = 3;

/** Parse an ISO calendar date as Ethiopia (Africa/Addis_Ababa) calendar parts. */
export function parseDateString(dateStr: string) {
  const match = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(dateStr);
  if (!match) throw new Error("Date must use YYYY-MM-DD format.");
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    throw new Error("Invalid calendar date.");
  }
  return { y, m, d };
}

/** Start/end of an Ethiopia calendar day, independent of the server timezone. */
export function getDayBounds(dateStr: string) {
  const { y, m, d } = parseDateString(dateStr);
  const startOfDay = new Date(Date.UTC(y, m - 1, d, -ETHIOPIA_UTC_OFFSET_HOURS));
  return {
    startOfDay,
    endOfDay: new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000 - 1),
  };
}

/** Build a slot at an Ethiopia local hour (0–23), stored as a UTC instant. */
export function slotAtLocalHour(dateStr: string, hour: number) {
  const { y, m, d } = parseDateString(dateStr);
  const startTime = new Date(Date.UTC(y, m - 1, d, hour - ETHIOPIA_UTC_OFFSET_HOURS));
  const endTime = new Date(startTime.getTime() + 60 * 60 * 1000);
  return { startTime, endTime };
}

/** Hour stored on Field opening/closing (@db.Time via numberToHour). */
export function timeFieldHour(value: Date): number {
  return value.getUTCHours();
}

/** Return the Ethiopia local hour for a UTC timestamp. */
export function ethiopiaHour(value: Date): number {
  return (value.getUTCHours() + ETHIOPIA_UTC_OFFSET_HOURS) % 24;
}

/** Format a UTC instant as the Ethiopia calendar date YYYY-MM-DD. */
export function ethiopiaDateString(value: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}
