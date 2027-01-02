import { Payment, Slot } from "../store/bookingStore";

/** Same formula as backend payment.service createPayment */
export function calculatePayment(
  fieldPricePerHour: number,
  startTime: string | Date,
  endTime: string | Date,
): Payment {
  const start = new Date(startTime);
  const end = new Date(endTime);

  let duration =
    (end.getTime() - start.getTime()) / (1000 * 60 * 60);
  duration = Number.isNaN(duration) || duration <= 0 ? 1 : duration;

  const amount = fieldPricePerHour * duration;
  const vat = amount * 0.15;
  const serviceCharge = amount * 0.05;
  const total = amount + vat + serviceCharge;

  return { amount, vat, serviceCharge, total };
}

/** Use confirmed payment from API when present; otherwise preview for review step. */
export function resolvePaymentDetails(slot: Slot | null): Payment | null {
  if (!slot) return null;
  if (slot.payment) return slot.payment;

  // slot.price = field base price per hour (from public field list)
  const payment = calculatePayment(slot.price, slot.startTime, slot.endTime);
  if (!slot.needsOpponents) return payment;
  return {
    amount: payment.amount * 0.5,
    vat: payment.vat * 0.5,
    serviceCharge: payment.serviceCharge * 0.5,
    total: payment.total * 0.5,
  };
}
