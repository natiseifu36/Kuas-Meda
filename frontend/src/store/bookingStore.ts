// frontend/src/store/bookingStore.ts
import { create } from "zustand";

// Slot object
export interface Slot {
  id: string;
  fieldId: string;
  fieldName?: string;
  startTime: string | Date;
  endTime: string | Date;
  price: number;

  // ✅ Attach confirmed payment
  payment?: Payment;
}

// User info
export interface UserInfo {
  fullName: string;
  email: string;
  phone: string;
  additionalPhone?: string;
}

// Payment object
export interface Payment {
  amount: number;
  vat: number;
  serviceCharge: number;
  total: number;
}

// Booking state
interface BookingState {
  step: number;
  slot: Slot | null;
  userInfo: UserInfo | null;
  paymentCode: string;
  bookingId?: string;

  payment?: Payment;

  setStep: (step: number) => void;
  setSlot: (slot: Slot) => void;
  setUserInfo: (data: UserInfo) => void;
  setPaymentCode: (code: string) => void;
  setBookingId: (id: string) => void;
  setPayment: (payment: Payment) => void;
  reset: () => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  step: 0,
  slot: null,
  userInfo: null,
  paymentCode: "",
  bookingId: undefined,
  payment: undefined,

  setStep: (step) => set({ step }),
  setSlot: (slot) => set({ slot }),
  setUserInfo: (userInfo) => set({ userInfo }),
  setPaymentCode: (paymentCode) => set({ paymentCode }),
  setBookingId: (bookingId) => set({ bookingId }),
  setPayment: (payment) => set({ payment }),

  reset: () =>
    set({
      step: 0,
      slot: null,
      userInfo: null,
      paymentCode: "",
      bookingId: undefined,
      payment: undefined,
    }),
}));