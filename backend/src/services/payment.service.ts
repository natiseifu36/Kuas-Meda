// backend/src/services/payment.service.ts
import prisma from "../config/prisma";

// Type for creating a payment
interface CreatePaymentInput {
  bookingId: string;
  // Optional overrides for amounts
  amount?: number;
  vat?: number;
  serviceCharge?: number;
  total?: number;
}

// Get all payments with optional filters
export const getAllPayments = async (
  query: { status?: string; startDate?: string | Date; endDate?: string | Date },
  ownerId?: string,
  fieldId?: string,
) => {
  const { status, startDate, endDate } = query;

  return prisma.payment.findMany({
    where: {
      status,
      ...(ownerId ? { booking: { field: { ownerId }, ...(fieldId ? { fieldId } : {}) } } : {}),
      createdAt: {
        gte: startDate ? new Date(startDate) : undefined,
        lte: endDate ? new Date(endDate) : undefined,
      },
    },
    include: {
      booking: {
        include: {
          user: { select: { id: true, full_name: true, email: true, phone: true } },
          field: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
};

// Get dashboard summary
export const getDashboardData = async () => {
  const totalPayments = await prisma.payment.count();
  const confirmedPayments = await prisma.payment.count({
    where: { status: "CONFIRMED" },
  });
  const failedPayments = await prisma.payment.count({
    where: { status: "FAILED" },
  });

  const revenue = await prisma.payment.aggregate({
    _sum: { total: true },
    where: { status: "CONFIRMED" },
  });

  return {
    totalPayments,
    confirmedPayments,
    failedPayments,
    totalRevenue: revenue._sum.total ?? 0,
  };
};

// Manual confirmation is retained for legacy records; new bookings are approved by email OTP.
export const confirmPaymentById = async (id: string) => {
  return prisma.$transaction(async (tx) => {
    const initial = await tx.payment.findUnique({ where: { id }, include: { booking: true } });
    if (!initial) throw new Error("Payment not found.");
    const lockedRows = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "Slot" WHERE "id" = ${initial.booking.slotId} FOR UPDATE
    `;
    if (!lockedRows.length) throw new Error("The reserved slot no longer exists.");

    const payment = await tx.payment.findUnique({ where: { id }, include: { booking: true } });
    if (!payment || payment.status !== "PENDING") throw new Error("This payment is not pending.");
    if (payment.booking.status !== "pending") throw new Error("This booking is no longer pending.");
    if (!payment.booking.emailVerifiedAt) throw new Error("Customer email has not been verified.");
    const lock = await tx.slotLock.findFirst({
      where: { slotId: payment.booking.slotId, lockedUntil: { gt: new Date() } },
    });
    if (!lock) throw new Error("The reservation expired. Ask the customer to book again.");
    const slot = await tx.slot.findUnique({ where: { id: payment.booking.slotId } });
    const bookedSlotMarker = payment.booking.userId ?? payment.booking.id;
    if (!slot || (slot.userId && slot.userId !== bookedSlotMarker)) {
      throw new Error("The slot is no longer available.");
    }

    const updatedPayment = await tx.payment.update({ where: { id }, data: { status: "CONFIRMED" } });
    await tx.booking.update({
      where: { id: payment.bookingId },
      data: { status: "confirmed", paymentCode: null },
    });
    await tx.slot.update({
      where: { id: payment.booking.slotId },
      // Slot.userId is a booking marker for guest bookings, not an account FK.
      data: { userId: payment.booking.userId ?? payment.booking.id },
    });
    await tx.slotLock.deleteMany({ where: { slotId: payment.booking.slotId } });
    return updatedPayment;
  });
};

// A manually failed legacy payment cancels its pending booking and releases its reservation.
export const failPaymentById = async (id: string) => {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { id }, include: { booking: true } });
    if (!payment) throw new Error("Payment not found.");
    if (payment.status !== "PENDING") throw new Error("Only pending payments can be failed.");
    const updated = await tx.payment.update({ where: { id }, data: { status: "FAILED" } });
    await tx.booking.updateMany({
      where: { id: payment.bookingId, status: "pending" },
      data: { status: "cancelled", paymentCode: null },
    });
    await tx.slotLock.deleteMany({ where: { slotId: payment.booking.slotId } });
    return updated;
  });
};

// Create a payment linked to a booking
export const createPayment = async (data: CreatePaymentInput) => {
  const bookingWithField = await prisma.booking.findUnique({
    where: { id: data.bookingId },
    include: {
      field: true,
      slot: true, // ✅ IMPORTANT
    },
  });

  if (!bookingWithField || !bookingWithField.field || !bookingWithField.slot) {
    throw new Error("Booking, field, or slot not found");
  }

  const { field, slot } = bookingWithField;

  // ✅ Calculate duration in hours
  let duration =
    (new Date(slot.endTime).getTime() - new Date(slot.startTime).getTime()) /
    (1000 * 60 * 60);

  // handle NaN, 0, negative
  duration = isNaN(duration) || duration <= 0 ? 1 : duration;

  // ✅ Base amount
  const amount = field.price * duration;

  // ✅ Charges
  const vat = amount * 0.15;
  const serviceCharge = amount * 0.05;

  const total = amount + vat + serviceCharge;

  return prisma.payment.create({
    data: {
      bookingId: data.bookingId,
      fieldId: field.id,
      amount,
      vat,
      serviceCharge,
      total,
      status: "PENDING",
    },
  });
};

// ✅ Fetch payment by booking ID
export const getPaymentByBookingId = async (bookingId: string) => {
  return prisma.payment.findFirst({
    where: { bookingId },
  });
};