// frontend/src/api/adminApi.ts
import baseAPI from "./baseAPI";
import FieldWithBookingStatus from "../pages/dashboard/BookingPage";

// ----- Types -----
export interface OwnerStats {
  total: number;
  approved: number;
  pending: number;
  rejected: number;
  pendingList: any[];
}

export interface FieldStats {
  totalFields: number;
  booked: number;
  notBooked: number;
  bookingsToday: number;
}

export interface BookingStats {
  totalSlotsToday: number;
  bookedToday: number;
  unBookedToday: number;
  missedToday: number;
}

export interface IssueStats {
  totalIssues: number;
  resolved: number;
  inProgress: number;
}

export interface PaymentStats {
  todayIncome: number;
  totalIncome: number;
  weekIncome: number;
  revenue?: number;
}

export interface AgentStats {
  totalAgents: number;
  assignedToday: number;
  topAgent: { id: string; name: string; closedCases: number };
}

export interface DashboardData {
  owners: OwnerStats;
  fields: FieldStats & {
    ownerFields?: FieldStats;
    assignedFields?: FieldStats;
  };
  bookings: BookingStats & { ownerBookings?: BookingStats };
  issues: IssueStats & { ownerIssues?: IssueStats; agentIssues?: IssueStats };
  payments: PaymentStats & { ownerPayments?: PaymentStats };
  agents: AgentStats;
  role: "Admin" | "Owner" | "Agent";
}

export interface SlotWithStatus {
  id: string;
  startTime: string;
  endTime?: string;
  userId?: string | null;
  isBooked: boolean;
  isMissed: boolean;
  bookingStatus?: string | null;
}

export interface FieldWithBookingStatus {
  id: string;
  field_name: string;
  field_location: string;
  totalSlots: number;
  bookedSlots: number;
  unbookedSlots: number;
  missedSlots: number;
  owner?: {
    id: string;
    name?: string;
  };
}

// ----- API Functions -----
export const fetchDashboardData = async (): Promise<DashboardData> => {
  // Use path without leading slash so axios appends to baseURL: /api + admin/dashboard = /api/admin/dashboard
  const response = await baseAPI.get("admin/dashboard");
  const body = response.data as Record<string, unknown> | DashboardData;
  if (
    body &&
    typeof body === "object" &&
    "data" in body &&
    typeof (body as any).data === "object"
  ) {
    return (body as { data: DashboardData }).data;
  }
  return body as DashboardData;
};

export const approveOwner = async (id: string): Promise<void> => {
  await baseAPI.post(`admin/owners/${id}/approve`);
};

export const rejectOwner = async (id: string): Promise<void> => {
  await baseAPI.post(`admin/owners/${id}/reject`);
};

export const getFieldsWithBookingStatus = async (date: string, fieldSlug?: string) => {
  const res = await baseAPI.get<FieldWithBookingStatus[]>(
    "/admin/fields",
    { params: { date, ...(fieldSlug ? { fieldSlug } : {}) } },
  );
  return res.data;
};

export const getSlotsForField = async (date: string, fieldId: string) => {
  const res = await baseAPI.get<SlotWithStatus[]>(
    `/admin/fields/slots/${fieldId}?date=${date}`,
  );
  return res.data;
};

export const generateSlotsForField = async (fieldId: string, date?: string) => {
  const res = await baseAPI.post("/slots/generate", { fieldId, date });
  return res.data;
};
