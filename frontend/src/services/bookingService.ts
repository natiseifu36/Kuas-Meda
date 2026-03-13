// frontend/src/services/bookingService.ts
import baseApi from "../api/baseAPI";

export interface UserInfo {
  fullName: string;
  email: string;
  phone: string;
  additionalPhone?: string;
}

export interface BookingData extends UserInfo {
  fieldId: string;
  slotId: string;
  date: string;
}

export interface BookingResponse {
  id: string;
  paymentCode: string;
  status: "pending" | "confirmed";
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
}

/**
 * Booking service wrapper
 */
export const bookingService = {
  createBooking: async (data: BookingData): Promise<BookingResponse> => {
    const res = await baseApi.post("/bookings/create", data);
    return res.data.booking;
  },

  verifyPayment: async (
    bookingId: string,
    code: string,
  ): Promise<BookingResponse> => {
    const res = await baseApi.post("/bookings/verify-payment", {
      bookingId,
      code,
    });
    return res.data.booking;
  },
};
