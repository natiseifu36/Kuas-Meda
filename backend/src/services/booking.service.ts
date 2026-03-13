// backend/src/services/booking.service.ts
import prisma from "../config/prisma";
import otpService from "./otp.service";
import emailService from "./email.service";

interface BookingInput {
  fullName: string;
  email: string;
  phone: string;
  additionalPhone?: string;
  fieldId: string;
  slotId: string;
  date: string | Date;
}

class BookingService {
  async createBookingWithUser(input: BookingInput) {
    const { fullName, email, phone, additionalPhone, fieldId, slotId, date,  } =
      input;

    // Create or update user
    const user = await prisma.user.upsert({
      where: { email },
      update: {
        full_name: fullName,
        phone,
        additional_phone: additionalPhone,
      },
      create: {
        full_name: fullName,
        email,
        phone,
        additional_phone: additionalPhone,
        role: "User",
      },
    });

    // Get field
    const field = await prisma.field.findUnique({
      where: { id: fieldId},
    });

    if (!field) {
      throw new Error("Field not found");
    }

    // Check slot availability
    const existingBooking = await prisma.booking.findFirst({
      where: {
        fieldId,
        slotId,
        date: new Date(date),
        status: "confirmed",
      },
    });

    if (existingBooking) {
      throw new Error("Slot already booked");
    }

    // Generate OTP
    const paymentCode = otpService.generateOtp(6);

    // Create booking
    const booking = await prisma.booking.create({
      data: {
        fieldId,
        slotId,
        userId: user.id,
        date: new Date(date),
        totalPrice: field.price,
        status: "pending",
        paymentCode,
      },
      include: {
        user: true,
        field: true,
        slot: true,
      },
    });

    // Send OTP email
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

    return booking;
  } 

  async verifyPayment(bookingId: string, code: string) {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { user: true, field: true, slot: true },
    });

    if (!booking) {
      throw new Error("Booking not found");
    }

    if (booking.paymentCode !== code) {
      throw new Error("Invalid OTP");
    }

    // Update booking
    const updatedBooking = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: "confirmed",
      },
      include: {
        user: true,
        field: true,
        slot: true,
      },
    });

    // Assign slot to user
    await prisma.slot.update({
      where: { id: booking.slotId },
      data: {
        userId: booking.userId,
      },
    });

    // Send confirmation email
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
            <li>Amount Paid: ${booking.totalPrice} ETB</li>
          </ul>

          <p>Thank you for choosing Kuas-Meda!</p>
          <br/>
          <strong>Kuas-Meda Team</strong>
        `,
      });
    } catch (err) {
      console.error("Failed to send confirmation email:", err);
    }

    return updatedBooking;
  }
}

export const bookingService = new BookingService(); 