// frontend/src/store/useRegistrationStore.ts
import { create } from "zustand";

export interface Field {
  field_name: string;
  field_location: string;
  field_latitude?: number;
  field_longitude?: number;
  capacity: number;
  hasFloodlights: boolean;
  hasShower: boolean;
  hasLockerRoom: boolean;
  slotDurationMinutes: number;
  minBookingSlots: number;
  maxBookingSlots: number;
  opening_time: number;
  closing_time: number;
  break_start?: number;
  break_end?: number;
  size: number;
  price: number;
}

export interface UserInfo {
  full_name: string;
  email: string;
  phone: string;
  additional_phone?: string;
}

interface RegistrationState {
  user: UserInfo | null;
  fields: Field[];
  setUser: (user: UserInfo) => void;
  setFields: (fields: Field[]) => void;
  reset: () => void;
}

export const useRegistrationStore = create<RegistrationState>((set) => ({
  user: null,
  fields: [],
  setUser: (user) => set({ user }),
  setFields: (fields) => set({ fields }),
  reset: () => set({ user: null, fields: [] }),
}));
