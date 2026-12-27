// frontend/src/hooks/useBooking.ts
import { message } from "antd";
import { useBookingStore, UserInfo, Payment } from "../store/bookingStore";
import { bookingService, BookingResponse, BookingData } from "../services/bookingService";

export const useBooking = () => {
  const { step, setStep, slot, setSlot, userInfo, setUserInfo, requestId, setRequestId, setBookingId, reset } = useBookingStore();

  const submitUserInfo = (data: UserInfo) => {
    setUserInfo(data);
    setStep(1);
    message.success("Customer information saved.");
  };

  // Sending the OTP creates only a temporary verification request. It does not reserve the slot.
  const confirmBooking = async () => {
    if (!userInfo) return message.error("Customer information is missing.");
    if (!slot) return message.error("Selected time slot is missing.");
    if (!userInfo.termsAccepted) return message.error("Please accept the booking terms.");
    const bookingData: BookingData = {
      ...userInfo, fieldId: slot.fieldId, slotId: slot.id, slotIds: slot.slotIds?.length ? slot.slotIds : [slot.id], needsOpponents: slot.isOpponentJoinable ? false : slot.needsOpponents,
      date: slot.startTime instanceof Date ? slot.startTime.toISOString() : slot.startTime,
    };
    try {
      const result = await bookingService.requestBookingCode(bookingData);
      setRequestId(result.requestId);
      setStep(2);
      message.success("Verification code sent. Enter it to confirm your booking.");
    } catch (error: any) {
      message.error(error.response?.data?.message || error.message || "Could not send verification code.");
    }
  };

  const resendCode = async () => {
    if (!requestId) return message.error("Booking verification request is missing. Please start the booking again.");
    try {
      const result = await bookingService.resendBookingCode(requestId);
      message.success("A new verification code has been sent. Your previous code is no longer valid.");
      return result;
    } catch (error: any) {
      message.error(error.response?.data?.message || error.message || "Could not resend verification code.");
      throw error;
    }
  };

  const verifyCode = async (code: string) => {
    if (!requestId) return message.error("Booking verification request is missing. Please start again.");
    if (!/^\d{6}$/.test(code)) return message.error("Enter the six-digit code.");
    try {
      const booking: BookingResponse = await bookingService.verifyPayment(requestId, code);
      if (!booking.slot || !booking.field) return message.error("Booking details are incomplete.");
      const payment: Payment | undefined = booking.payment ? {
        amount: booking.payment.amount, vat: booking.payment.vat,
        serviceCharge: booking.payment.serviceCharge, total: booking.payment.total,
      } : undefined;
      setBookingId(booking.id);
      const bookedSlots = (booking.slots || []).map(item => item.slot).sort((a,b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
      const firstSlot = bookedSlots[0] || booking.slot;
      const lastSlot = bookedSlots[bookedSlots.length - 1] || booking.slot;
      setSlot({
        id: firstSlot.id, fieldId: booking.field.id, fieldName: booking.field.field_name,
        startTime: firstSlot.startTime, endTime: lastSlot.endTime,
        slotIds: bookedSlots.map(item => item.id), price: payment?.total ?? booking.field.price, payment,
      });
      setStep(3);
      message.success("Email OTP verified. Your booking and payment are approved and confirmed.");
    } catch (error: any) {
      message.error(error.response?.data?.message || error.message || "Code verification failed.");
    }
  };

  return { step, slot, setSlot, userInfo, requestId, confirmBooking, resendCode, verifyCode, finishBooking: reset, reset, setStep, submitUserInfo };
};
