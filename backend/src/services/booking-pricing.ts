export interface BookingTotals {
  amount: number;
  vat: number;
  serviceCharge: number;
  total: number;
}

/** Calculate the same base, VAT, and service charge for full or opponent-share bookings. */
export function calculateBookingTotals(pricePerHour: number, durationMinutes: number, multiplier = 1): BookingTotals {
  if (!Number.isFinite(pricePerHour) || pricePerHour < 0) throw new Error("Field price is invalid.");
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) throw new Error("Booking duration is invalid.");
  if (multiplier !== 1 && multiplier !== 0.5) throw new Error("Booking payment share is invalid.");
  const amount = pricePerHour * (durationMinutes / 60) * multiplier;
  const vat = amount * 0.15;
  const serviceCharge = amount * 0.05;
  return { amount, vat, serviceCharge, total: amount + vat + serviceCharge };
}
