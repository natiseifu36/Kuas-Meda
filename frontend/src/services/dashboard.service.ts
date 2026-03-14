// frontend/src/services/dashboard.service.ts
import baseApi from "../api/baseAPI";

export interface DashboardData {
  owners: {
    total: number;
    approved: number;
    pending: number;
    rejected: number;
    pendingList: any[]; // keep as any[] since pendingList now handled separately
  };
  fields: {
    totalFields: number;
    booked: number;
    notBooked: number;
    bookingsToday: number;
    allFields?: any[];
  };
  bookings: {
    totalSlotsToday: number;
    bookedToday: number;
    unBookedToday: number;
    missedToday: number;
  };
  issues: {
    totalIssues: number;
    resolved: number;
    inProgress: number;
  };
  payments: {
    todayIncome: number;
    totalIncome: number;
    weekIncome: number;
    revenue: number;
  };
  agents: {
    totalAgents: number;
    assignedToday: number;
    topAgent: {
      id: string;
      name: string;
      closedCases: number;
    };
  };
  role: string;
}

// Admin dashboard
export const getAdminDashboard = async (): Promise<DashboardData> => {
  const response = await baseApi.get("/admin/dashboard");
  return response.data;
};

// Owner dashboard
export const getOwnerDashboard = async (
  ownerId: string,
): Promise<DashboardData> => {
  const response = await baseApi.get("/owner/dashboard");
  return response.data;
};

// Agent dashboard
export const getAgentDashboard = async (
  agentId: string,
): Promise<DashboardData> => {
  const response = await baseApi.get("/agent/dashboard");
  return response.data;
};
