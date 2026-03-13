// frontend/src/services/dashboard.service.ts
import baseApi from "../api/baseAPI";

export interface Owner {
  id: string;
  full_name: string;
  createdAt: string;
  status: "Pending" | "Approved" | "Rejected";
}

export interface DashboardData {
  owners: {
    total: number;
    approved: number;
    pending: number;
    rejected: number;
    pendingList: Owner[];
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

// New: Owners API
export const getDashboardOwners = async () => {
  const response = await baseApi.get("/admin/owners/pending");
  return response.data;
};
 
export const approveOwner = async (ownerId: string): Promise<void> => {
  await baseApi.post(`/admin/owners/${ownerId}/approve`);
};

export const rejectOwner = async (ownerId: string): Promise<void> => {
  await baseApi.post(`/owners/${ownerId}/reject`);
};
