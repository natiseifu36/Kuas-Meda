// frontend/src/serices/payment.service.ts
import baseAPI from "../api/baseAPI";

// Get payments
export const getPayments = async (params?: {
  status?: string;
  startDate?: string;
  endDate?: string;
  fieldSlug?: string;
}) => {
  const res = await baseAPI.get("/payments", { params });
  return res.data;
};

// Dashboard
export const getPaymentsDashboard = async () => {
  const res = await baseAPI.get("/payments/dashboard");
  return res.data;
};

// Confirm
export const confirmPayment = async (id: string) => {
  const res = await baseAPI.patch(`/payments/${id}/confirm`);
  return res.data;
};

// Fail
export const failPayment = async (id: string) => {
  const res = await baseAPI.patch(`/payments/${id}/fail`);
  return res.data;
};

// ✅ FIXED: removed amount (backend calculates it)
export const createPayment = async (data: {
  bookingId: string;
  method?: string;
}) => {
  const res = await baseAPI.post("/payments", data);
  return res.data;
};