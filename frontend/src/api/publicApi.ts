// frontend/src/api/publicApi.ts
import baseAPI from "./baseAPI";

/** Slot detail returned when fetching slots for a field */
export interface Slot {
  id: string;
  startTime: string;
  endTime?: string;
  isBooked: boolean;
  isMissed: boolean;
}

/** Summary of a field for listing page (lightweight) */
export interface FieldSummary {
  id: string;
  field_name: string;
  field_location: string;
  slotsCount: number; // number of available slots
  price: number; // price per slot
}

/**
 * Fetch all fields (summary only) for a given date and optional hour.
 * This avoids fetching full slot data until user clicks "View Slots".
 */
export const getAvailableFields = async (
  date: string,
  hour?: string,
): Promise<FieldSummary[]> => {
  const params: any = { date };
  if (hour) params.hour = hour;

  // Backend may return slot count under different keys (e.g. `slot_count`).
  const res = await baseAPI.get<any[]>("/public/available-fields", {
    params,
  });

  const data = Array.isArray(res.data) ? res.data : [];

  return data.map((f) => ({
    id: String(f.id),
    field_name: f.field_name ?? f.fieldName ?? "",
    field_location: f.field_location ?? f.fieldLocation ?? "",
    slotsCount: Number(
      f.slotsCount ??
        f.slotCount ??
        f.slot_count ??
        f.totalSlots ??
        f.availableSlots ??
        0,
    ),
    price: Number(f.price ?? f.field_price ?? f.slot_price ?? 0),
  }));
};

/**
 * Fetch slots for a specific field on a specific date.
 * This is called only when user clicks "View Slots".
 */
export const getSlotsByField = async (
  fieldId: string,
  date: string,
): Promise<Slot[]> => {
  const res = await baseAPI.get<Slot[]>("/public/available-slots", {
    params: { fieldId, date },
  });
  return res.data;
};

/** Payload for reporting an issue with a field */
export interface IssuePayload {
  fieldId: string;
  fieldName: string;
  description: string;
  title: string;
  date: string;
}

/** Create a new issue report */
export const createIssue = async (issue: IssuePayload) => {
  try {
    const response = await baseAPI.post("/api/issues", issue);
    return response.data;
  } catch (error) {
    console.error("Failed to create issue:", error);
    throw error;
  }
};
