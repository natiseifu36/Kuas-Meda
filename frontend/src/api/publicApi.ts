// frontend/src/api/publicApi.ts
import baseAPI from "./baseAPI";

export interface Slot {
  id: string;
  startTime: string;
  endTime?: string;
  isBooked: boolean;
  isMissed: boolean;
}

export interface FieldWithBookingStatus {
  id: string;
  field_name: string;
  field_location: string;
  price: number;
  slots: Slot[];
}

// Fetch fields with only available slots, optionally filtered by time
export const getAvailableFields = async (
  date: string,
  hour?: string,
): Promise<FieldWithBookingStatus[]> => {
  const params: any = { date };
  if (hour) params.hour = hour;

  const res = await baseAPI.get<FieldWithBookingStatus[]>(
    "/public/available-fields",
    { params },
  );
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
  try {
    const response = await baseAPI.post("/api/issues", issue);
    return response.data;
  } catch (error) {
    console.error("Failed to create issue:", error);
    throw error;
  }
};