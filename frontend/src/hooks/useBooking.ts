// frontend/src/hooks/useBooking.ts
import { message } from "antd";
import { useBookingStore, UserInfo, Payment } from "../store/bookingStore";
import { bookingService, BookingResponse, BookingData } from "../services/bookingService";

export const useBooking = () => {
  const {
    step, setStep, slot, setSlot, userInfo, setUserInfo,
    bookingId, setBookingId, reset,
  } = useBookingStore();

  const submitUserInfo = (data: UserInfo) => {
    setUserInfo(data);
    setStep(1);
    message.success("Customer information saved.");
  };

  const confirmBooking = async () => {
    if (!userInfo) return message.error("Customer information is missing.");
    if (!slot) return message.error("Selected time slot is missing.");
    if (!userInfo.termsAccepted) return message.error("Please accept the booking terms.");

    const bookingData: BookingData = {
      ...userInfo,
      fieldId: slot.fieldId,
      slotId: slot.id,
      date: slot.startTime instanceof Date ? slot.startTime.toISOString() : slot.startTime,
    };

    try {
      const booking: BookingResponse = await bookingService.createBooking(bookingData);
      setUserInfo({
        fullName: booking.user.full_name,
        email: booking.user.email,
        phone: booking.user.phone,
        additionalPhone: booking.user.additional_phone,
        termsAccepted: true,
      });

      const payment: Payment | undefined = booking.payment ? {
        amount: booking.payment.amount,
        vat: booking.payment.vat,
        serviceCharge: booking.payment.serviceCharge,
        total: booking.payment.total,
      } : undefined;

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
      message.success("Temporary reservation created. Check your email for the six-digit code.");
    } catch (error: any) {
      message.error(error.response?.data?.message || error.message || "Booking creation failed.");
    }
  };

  const verifyCode = async (code: string) => {
    if (!bookingId) return message.error("Booking reference is missing.");
    if (!/^\d{6}$/.test(code)) return message.error("Enter the six-digit code.");

    try {
      const booking: BookingResponse = await bookingService.verifyPayment(bookingId, code);
      if (!booking.slot || !booking.field) {
        return message.error("Booking confirmation details are incomplete.");
      }
      const payment: Payment | undefined = booking.payment ? {
        amount: booking.payment.amount,
        vat: booking.payment.vat,
        serviceCharge: booking.payment.serviceCharge,
        total: booking.payment.total,
      } : undefined;
      setSlot({
        id: booking.slot.id,
        fieldId: booking.field.id,
        fieldName: booking.field.field_name,
        startTime: booking.slot.startTime,
        endTime: booking.slot.endTime,
        price: payment?.total ?? booking.field.price,
        payment,
      });
      setStep(3);
      message.success("Email verified. Your booking is still pending until your Telebirr payment is independently verified.");
    } catch (error: any) {
      message.error(error.response?.data?.message || error.message || "Code verification failed.");
    }
  };

  return {
    step, slot, setSlot, userInfo, bookingId,
    submitUserInfo, confirmBooking, verifyCode,
    finishBooking: reset, reset, setStep,
  };
};
