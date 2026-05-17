// backend/src/services/booking.service.ts
import prisma from "../config/prisma";
import otpService from "./otp.service";
import emailService from "./email.service";
import * as paymentService from "./payment.service";

interface BookingInput {
  fullName: string;
  email: string;
  phone: string;
  additionalPhone?: string;
  fieldId: string;
  slotId: string;
  date: string | Date;
  paymentMethod?: string;
}

class BookingService {
  // Create booking AND payment
  async createBookingWithPayment(input: BookingInput) {
    const { fullName, email, phone, additionalPhone, fieldId, slotId, date } =
      input;

    // 1️⃣ Check and create user
    let user = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { phone }],
      },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          full_name: fullName,
          email,
          phone,
          additional_phone: additionalPhone,
          role: "User",
        },
      });
    }

    // 2️⃣ Get field
    const field = await prisma.field.findUnique({ where: { id: fieldId } });
    if (!field) throw new Error("Field not found");

    // 3️⃣ Check slot availability
    const existingBooking = await prisma.booking.findFirst({
      where: { fieldId, slotId, date: new Date(date), status: "confirmed" },
    });
    if (existingBooking) throw new Error("Slot already booked");

    // 4️⃣ Generate OTP
    const paymentCode = otpService.generateOtp(6);

    // 5️⃣ Create booking
    const booking = await prisma.booking.create({
      data: {
        fieldId,
        slotId,
        userId: user.id,
        date: new Date(date),
        status: "pending",
        paymentCode,
        totalPrice: 0,
      },
      include: { user: true, field: true, slot: true },
    });

    // 6️⃣ Create payment record
    const payment = await paymentService.createPayment({
      bookingId: booking.id,
    });

    // Update booking totalPrice with payment total
    await prisma.booking.update({
      where: { id: booking.id },
      data: { totalPrice: payment.total },
    });

    // 7️⃣ Send OTP email safely
    try {
      await emailService.sendEmail({
        from: process.env.FROM_EMAIL,
        to: user.email,
        subject: "Your Booking OTP",
        html: `
          <h2>Hello ${user.full_name}</h2>
          <p>Your OTP for booking payment is:</p>
          <h1>${paymentCode}</h1>
          <p>Please use this code to confirm your booking.</p>
          <br/>
          <strong>Kuas-Meda Team</strong>
        `,
      });
    } catch (err) {
      console.error("Failed to send OTP email:", err);
    }

    return { booking, payment };
  }

  // Verify payment using OTP AND return payment info
  async verifyPaymentWithDetails(bookingId: string, code: string) {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { user: true, field: true, slot: true },
    });
    if (!booking) throw new Error("Booking not found");
    if (booking.paymentCode !== code) throw new Error("Invalid OTP");

    // 1️⃣ Get payment record first
    const payment = await prisma.payment.findFirst({ where: { bookingId } });
    if (!payment) throw new Error("Payment not found for booking");

    // 2️⃣ Confirm booking
    const updatedBooking = await prisma.booking.update({
      where: { id: bookingId },
      data: { status: "confirmed" },
      include: { user: true, field: true, slot: true },
    });

    // 3️⃣ Update payment using its unique ID
    const updatedPayment = await prisma.payment.update({
      where: { id: payment.id }, // ✅ Use unique ID instead of bookingId
      data: { status: "CONFIRMED" },
    });

    // 4️⃣ Assign slot to user
    await prisma.slot.update({
      where: { id: booking.slotId },
      data: { userId: booking.userId },
    });

    // 5️⃣ Send confirmation email
    try {
      await emailService.sendEmail({
        from: process.env.FROM_EMAIL,
        to: booking.user.email,
        subject: "Booking Confirmed ✅",
        html: `
          <h2>Hello ${booking.user.full_name}</h2>
          <p>Your booking is confirmed.</p>
          <ul>
            <li>Field: ${booking.field.field_name}</li>
            <li>Date: ${booking.date.toDateString()}</li>
            <li>Time: ${booking.slot.startTime.toLocaleTimeString()} - ${booking.slot.endTime.toLocaleTimeString()}</li>
            <li>Amount Paid: ${updatedPayment.total} ETB</li>
            <li>Booking ID: ${booking.id}</li>
          </ul>
          <p>Thank you for choosing Kuas-Meda!</p>
          <br/>
          <strong>Kuas-Meda Team</strong>
        `,
      });
    } catch (err) {
      console.error("Failed to send confirmation email:", err);
    }

    return { updatedBooking, payment: updatedPayment };
  }
}

export const bookingService = new BookingService();
