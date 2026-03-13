// frontend/src/store/bookingStore.ts
import { create } from "zustand";

// Type for slot object
export interface Slot {
  id: string;
  fieldId: string;
  fieldName?: string; // <-- add this
  startTime: string | Date;
  endTime: string | Date;
  price: number;
}

// Type for user info
export interface UserInfo {
  fullName: string;
  email: string;
  phone: string;
  additionalPhone?: string;
}

// Type for booking state
interface BookingState {
  step: number; // 0: select slot, 1: user info, 2: confirm booking, 3: verify OTP, 4: receipt
  slot: Slot | null;
  userInfo: UserInfo | null;
  paymentCode: string;
  bookingId?: string;

  setStep: (step: number) => void;
  setSlot: (slot: Slot) => void;
  setUserInfo: (data: UserInfo) => void;
  setPaymentCode: (code: string) => void;
  setBookingId: (id: string) => void;
  reset: () => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  step: 0,
  slot: null,
  userInfo: null,
  paymentCode: "",
  bookingId: undefined,

  setStep: (step) => set({ step }),
  setSlot: (slot) => set({ slot }),
  setUserInfo: (userInfo) => set({ userInfo }),
  setPaymentCode: (paymentCode) => set({ paymentCode }),
  setBookingId: (bookingId) => set({ bookingId }),

  reset: () =>
    set({
      step: 0,
      slot: null,
      userInfo: null,
      paymentCode: "",
      bookingId: undefined,
    }),
}));
 