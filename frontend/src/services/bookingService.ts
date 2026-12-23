// frontend/src/services/bookingService.ts
import baseApi from "../api/baseAPI";

export interface UserInfo {
  fullName: string;
  email: string;
  phone: string;
  additionalPhone?: string;
  termsAccepted: boolean;
}

export interface BookingData extends UserInfo {
  fieldId: string;
  slotId: string;
  date: string;
}

export interface BookingResponse {
  id: string;
  status: "pending" | "confirmed" | "cancelled";
  totalPrice: number;
  date: string;
  userId: string;
  slotId: string;
  fieldId: string;
  user: {
    id: string;
    full_name: string;
    email: string;
    phone: string;
    additional_phone?: string;
  };
  slot: {
    id: string;
    fieldId: string;
    startTime: string;
    endTime: string;
  };
  field: {
    id: string;
    field_name: string;
    price: number;
  };
  payment?: {
    id: string;
    bookingId: string;
    fieldId: string;
    amount: number;
    vat: number;
    serviceCharge: number;
    total: number;
    status: string;
    createdAt: string;
    updatedAt: string;
  };
}

export const bookingService = {
  createBooking: async (data: BookingData): Promise<BookingResponse> => {
    const response = await baseApi.post("/bookings/create", data);
    return { ...response.data.booking, payment: response.data.payment };
  },

  verifyPayment: async (bookingId: string, code: string): Promise<BookingResponse> => {
    const response = await baseApi.post("/bookings/verify-payment", { bookingId, code });
    return { ...response.data.booking, payment: response.data.payment };
  },
};
