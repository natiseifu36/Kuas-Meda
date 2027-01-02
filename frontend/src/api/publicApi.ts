// frontend/src/api/publicApi.ts
import baseAPI from "./baseAPI";

export interface Slot {
  id: string;
  startTime: string;
  endTime?: string;
  isBooked: boolean;
  isMissed: boolean;
  needsOpponents?: boolean;
  isOpponentJoinable?: boolean;
  customerCount?: number;
}

export interface FieldSummary {
  id: string;
  field_name: string;
  field_location: string;
  hasShower: boolean;
  hasLockerRoom: boolean;
  slotsCount: number;
  price: number;
  slotDurationMinutes: number;
  minBookingSlots: number;
  maxBookingSlots: number;
}

export const getAvailableFields = async (
  date: string,
  time?: string,
  fieldId?: string,
): Promise<FieldSummary[]> => {
  const params: { date: string; time?: string; fieldId?: string } = { date };
  if (time) params.time = time;
  if (fieldId) params.fieldId = fieldId;

  const res = await baseAPI.get<any[]>("/public/available-fields", { params });
  const data = Array.isArray(res.data) ? res.data : [];
  return data.map((field) => ({
    id: String(field.id),
    field_name: field.field_name ?? field.fieldName ?? "",
    field_location: field.field_location ?? field.fieldLocation ?? "",
    hasShower: Boolean(field.hasShower),
    hasLockerRoom: Boolean(field.hasLockerRoom),
    slotsCount: Number(field.slotsCount ?? field.slotCount ?? field.slot_count ?? field.totalSlots ?? field.availableSlots ?? 0),
    price: Number(field.price ?? field.pricePerHour ?? field.price_per_hour ?? field.fieldPrice ?? field.field_price ?? field.slot_price ?? 0),
    slotDurationMinutes: Number(field.slotDurationMinutes ?? 60),
    minBookingSlots: Number(field.minBookingSlots ?? 1),
    maxBookingSlots: Number(field.maxBookingSlots ?? 4),
  }));
};

export const getSlotsByField = async (fieldId: string, date: string): Promise<Slot[]> => {
  const res = await baseAPI.get<Slot[]>("/public/available-slots", {
    params: { fieldId, date },
  });
  return res.data;
};

export interface IssuePayload {
  fieldId: string;
  fieldName: string;
  description: string;
  title: string;
  date: string;
}

export const createIssue = async (issue: IssuePayload) => {
  const response = await baseAPI.post("/issues", issue);
  return response.data;
};
