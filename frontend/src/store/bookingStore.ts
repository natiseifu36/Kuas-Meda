// frontend/src/store/bookingStore.ts
import { create } from "zustand";

export interface SelectedBookingSlot {
  id: string;
  startTime: string | Date;
  endTime: string | Date;
}
export interface Slot {
  id: string; fieldId: string; fieldName?: string; slotIds?: string[];
  selectedSlots?: SelectedBookingSlot[];
  needsOpponents?: boolean; isOpponentJoinable?: boolean;
  startTime: string | Date; endTime: string | Date; price: number; payment?: Payment;
}
export interface UserInfo {
  fullName: string; email: string; phone: string; additionalPhone?: string; termsAccepted: boolean;
}
export interface Payment { amount: number; vat: number; serviceCharge: number; total: number; }
interface BookingState {
  step: number; slot: Slot | null; userInfo: UserInfo | null;
  paymentCode: string; requestId?: string; bookingId?: string; payment?: Payment;
  codeExpiresInSeconds: number; resendAfterSeconds: number;
  setStep: (step: number) => void; setSlot: (slot: Slot) => void;
  setUserInfo: (data: UserInfo) => void; setPaymentCode: (code: string) => void;
  setRequestId: (id: string) => void; setBookingId: (id: string) => void;
  setOtpTimers: (codeExpiresInSeconds: number, resendAfterSeconds: number) => void;
  setPayment: (payment: Payment) => void; reset: () => void;
}
export const useBookingStore = create<BookingState>((set) => ({
  step: 0, slot: null, userInfo: null, paymentCode: "", requestId: undefined, bookingId: undefined, payment: undefined,
  codeExpiresInSeconds: 600, resendAfterSeconds: 60,
  setStep: (step) => set({ step }), setSlot: (slot) => set({ slot }),
  setUserInfo: (userInfo) => set({ userInfo }), setPaymentCode: (paymentCode) => set({ paymentCode }),
  setRequestId: (requestId) => set({ requestId }), setBookingId: (bookingId) => set({ bookingId }),
  setOtpTimers: (codeExpiresInSeconds, resendAfterSeconds) => set({ codeExpiresInSeconds, resendAfterSeconds }),
  setPayment: (payment) => set({ payment }),
  reset: () => set({ step: 0, slot: null, userInfo: null, paymentCode: "", requestId: undefined, bookingId: undefined, payment: undefined, codeExpiresInSeconds: 600, resendAfterSeconds: 60 }),
}));
