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
export const getAllPayments = async (query: {
  status?: string;
  startDate?: string | Date;
  endDate?: string | Date;
}) => {
  const { status, startDate, endDate } = query;

  return prisma.payment.findMany({
    where: {
      status,
      createdAt: {
        gte: startDate ? new Date(startDate) : undefined,
        lte: endDate ? new Date(endDate) : undefined,
      },
    },
    include: {
      booking: {
        include: {
          user: true,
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

// Confirm payment by ID
export const confirmPaymentById = async (id: string) => {
  return prisma.payment.update({
    where: { id },
    data: { status: "CONFIRMED" },
  });
};

// Fail payment by ID
export const failPaymentById = async (id: string) => {
  return prisma.payment.update({
    where: { id },
    data: { status: "FAILED" },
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