// frontend/src/services/field.service.ts
import baseAPI from "../api/baseAPI";

export interface Field {
  id: string;
  ownerId?: string;
  field_name: string;
  field_location: string;
  field_latitude?: number;
  field_longitude?: number;
  opening_hour?: number;
  closing_hour?: number;
  break_start_hour?: number;
  break_end_hour?: number;
  size?: number;
  capacity?: number;
  hasFloodlights?: boolean;
  hasShower?: boolean;
  hasLockerRoom?: boolean;
  price: number;
  slotDurationMinutes?: number;
  minBookingSlots?: number;
  maxBookingSlots?: number;
  onboardingStatus?: string;
}

// Unified fetch for admin & owner
export const getFields = async (fieldSlug?: string): Promise<Field[]> => {
  const res = await baseAPI.get("/fields", { params: fieldSlug ? { fieldSlug } : undefined });
  return res.data;
};

// Admin-only operations remain the same
export const createField = async (data: Partial<Field>) => {
  const res = await baseAPI.post("/fields", data);
  return res.data;
};
export const updateField = async (id: string, data: Partial<Field>) => {
  const res = await baseAPI.put(`/fields/${id}`, data);
  return res.data;
};
export const deleteField = async (id: string) => {
  const res = await baseAPI.delete(`/fields/${id}`);
  return res.data;
};
