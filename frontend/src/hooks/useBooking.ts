// frontend/src/hooks/useBooking.ts
import { message } from "antd";
import {
  useBookingStore,
  Slot,
  UserInfo,
  Payment,
} from "../store/bookingStore";
import {
  bookingService,
  BookingResponse,
  BookingData,
} from "../services/bookingService";

export const useBooking = () => {
  const {
    step,
    setStep,
    slot,
    setSlot,
    userInfo,
    setUserInfo,
    bookingId,
    setBookingId,
    reset,
  } = useBookingStore();

  /** Step 0: Submit user info */
  const submitUserInfo = (data: UserInfo) => {
    setUserInfo(data);
    setStep(1); // move to review
    message.success("User information saved.");
  };

  /** Step 1: Confirm booking (create booking in backend) */
  const confirmBooking = async () => {
    if (!userInfo) return message.error("User information is missing.");
    if (!slot) return message.error("Slot information is missing.");

    const bookingData: BookingData = {
      fullName: userInfo.fullName,
      email: userInfo.email,
      phone: userInfo.phone,
      additionalPhone: userInfo.additionalPhone,
      fieldId: slot.fieldId,
      slotId: slot.id,
      date:
        slot.startTime instanceof Date
          ? slot.startTime.toISOString()
          : slot.startTime,
    };

    try {
      const booking: BookingResponse =
        await bookingService.createBooking(bookingData);

      // Map user info
      setUserInfo({
        fullName: booking.user.full_name,
        email: booking.user.email,
        phone: booking.user.phone,
        additionalPhone: booking.user.additional_phone,
      });

      const payment: Payment | undefined = booking.payment
        ? {
            amount: booking.payment.amount,
            vat: booking.payment.vat,
            serviceCharge: booking.payment.serviceCharge,
            total: booking.payment.total,
          }
        : undefined;

      // Keep total from payment.total as requested.
      setSlot({
        id: booking.slot.id,
        fieldId: booking.field.id,
        fieldName: booking.field.field_name,
        startTime: booking.slot.startTime,
        endTime: booking.slot.endTime,
        price: payment?.total ?? booking.totalPrice ?? booking.field.price,
        payment,
      });

      setBookingId(booking.id);

      setStep(2);
      message.success("Booking created! OTP sent to your email.");
    } catch (err: any) {
      message.error(err.message || "Booking creation failed.");
    }
  };

  /** Step 2: Verify OTP/payment code */
  const verifyCode = async (code: string) => {
    if (!bookingId || bookingId.trim() === "") {
      return message.error("Booking ID is missing.");
    }

    try {
      // The service now returns booking with included payment object
      const updatedBooking: BookingResponse =
        await bookingService.verifyPayment(bookingId, code);

      if (!updatedBooking.slot || !updatedBooking.field) {
        return message.error("Booking data incomplete.");
      }

      const payment: Payment | undefined = updatedBooking.payment
        ? {
            amount: updatedBooking.payment.amount,
            vat: updatedBooking.payment.vat,
            serviceCharge: updatedBooking.payment.serviceCharge,
            total: updatedBooking.payment.total,
          }
        : undefined;

      setSlot({
        id: updatedBooking.slot.id,
        fieldId: updatedBooking.field.id,
        fieldName: updatedBooking.field.field_name,
        startTime: updatedBooking.slot.startTime,
        endTime: updatedBooking.slot.endTime,
        price: payment?.total ?? updatedBooking.field.price,
        payment,
      });

      setStep(3);
      message.success("Payment verified! Booking confirmed.");
    } catch (err: any) {
      message.error(err.message || "Invalid OTP. Please try again.");
    }
  };

  /** Step 3: Finish booking flow */
  const finishBooking = () => {
    reset();
  };

  return {
    step,
    slot,
    setSlot,
    userInfo,
    bookingId,
    submitUserInfo,
    confirmBooking,
    verifyCode,
    finishBooking,
    reset,
    setStep,
  };
};
