// frontend/src/services/dashboard.service.ts
import baseApi from "../api/baseAPI";

export interface DashboardData {
  owners?: {
    total: number;
    approved: number;
    pending: number;
    rejected: number;
  };
  fields: {
    totalFields: number;
    registeredToday?: number;
    unRegisteredToday?: number;
    booked?: number;
    notBooked?: number;
  };
  bookings?: {
    totalSlotsToday: number;
    bookedToday: number;
    unBookedToday: number;
    missedToday: number;
  };
  issues?: {
    totalIssues: number;
    resolved: number;
    inProgress: number;
  };
  payments?: {
    todayIncome: number;
    totalIncome: number;
    weekIncome: number;
    profit?: number;
  };
  agents?: {
    totalAgents: number;
    assignedToday: number;
    topAgent?: {
      id: string;
      name: string;
      closedCases: number;
    } | null;
  };
  role: string;
}

export const getAdminDashboard = async (): Promise<DashboardData> => {
  const response = await baseApi.get("/admin/dashboard");
  return response.data;
};

export const getOwnerDashboard = async (_ownerId: string, fieldSlug?: string): Promise<DashboardData> => {
  if (!fieldSlug) throw new Error("Your field website link is missing. Open your assigned field dashboard URL.");
  const response = await baseApi.get(`/owner/dashboard/${encodeURIComponent(fieldSlug)}`);
  return response.data;
};

export const getAgentDashboard = async (_agentId: string): Promise<DashboardData> => {
  const response = await baseApi.get("/agent/dashboard");
  return response.data;
};
