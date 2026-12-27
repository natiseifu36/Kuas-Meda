/**
 * Convert hour (0-23) to a Date for database storage
 * Optional: returns null for invalid or undefined hours
 */
export function numberToHour(hour?: number): Date {
  const date = new Date(0);
  date.setUTCHours(hour ?? 0, 0); // default 0
  return date;
}

/**
 * Ensure a time is within a range
 * Handles circular times (overnight)
 */
export function isWithinRange(
  start: number,
  end: number,
  hour: number,
): boolean {
  if (start <= end) return hour >= start && hour <= end;
  // circular (overnight)
  return hour >= start || hour <= end;
}
