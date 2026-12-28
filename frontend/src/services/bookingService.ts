// frontend/src/services/bookingService.ts
import baseApi from "../api/baseAPI";

export interface UserInfo {
  fullName: string; email: string; phone: string; additionalPhone?: string; termsAccepted: boolean;
}
export interface BookingData extends UserInfo { fieldId: string; slotId?: string; slotIds: string[]; date: string; needsOpponents?: boolean; }
export interface BookingResponse {
  id: string; status: "pending" | "confirmed" | "cancelled"; totalPrice: number; date: string;
  userId: string | null; slotId: string; fieldId: string; slots?: Array<{slotId:string;slot:{id:string;startTime:string;endTime:string}}>;
  user: { id: string; full_name: string; email: string; phone: string; additional_phone?: string } | null;
  slot: { id: string; fieldId: string; startTime: string; endTime: string };
  field: { id: string; field_name: string; price: number };
  payment?: { id: string; bookingId: string; fieldId: string; amount: number; vat: number; serviceCharge: number; total: number; status: string; createdAt: string; updatedAt: string };
  confirmationEmailSent?: boolean;
}
export interface BookingOtpResponse { requestId: string; codeExpiresInSeconds: number; resendAfterSeconds?: number; }
export const bookingService = {
  requestBookingCode: async (data: BookingData): Promise<BookingOtpResponse> => {
    const response = await baseApi.post("/bookings/create", data);
    return response.data;
  },
  resendBookingCode: async (requestId: string): Promise<BookingOtpResponse> => {
    const response = await baseApi.post("/bookings/resend-code", { requestId });
    return response.data;
  },
  verifyPayment: async (requestId: string, code: string): Promise<BookingResponse> => {
    const response = await baseApi.post("/bookings/verify-payment", { requestId, code });
    return { ...response.data.booking, payment: response.data.payment, confirmationEmailSent: response.data.confirmationEmailSent };
  },
};
