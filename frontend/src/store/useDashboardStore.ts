// frontend/src/store/useDashboardStore.ts
import { create } from "zustand";
import {
  getAdminDashboard,
  getOwnerDashboard,
  getAgentDashboard,
  approveOwner,
  rejectOwner,
  DashboardData,
  Owner as ServiceOwner,
} from "../services/dashboard.service";
import { useLoginStore } from "./loginStore";

export interface Owner {
  id: string;
  full_name: string;
  createdAt: string;
  status?: "pending" | "approved" | "rejected";
}

export interface OwnersState {
  total: number;
  approved: number;
  pending: number;
  rejected: number;
  pendingList: Owner[];
}

interface DashboardState {
  data?: DashboardData;
  owners?: OwnersState;
  loading: boolean;
  error?: string;
  fetchDashboard: () => Promise<void>;
  approveOwner: (ownerId: string) => Promise<void>;
  rejectOwner: (ownerId: string) => Promise<void>;
}

export const useDashboardStore = create<DashboardState>((set, get) => ({
  data: undefined,
  owners: undefined,
  loading: false,
  error: undefined,

  fetchDashboard: async () => {
    const user = useLoginStore.getState().user;

    if (!user) {
      set({ error: "No user logged in", data: undefined, owners: undefined });
      return;
    }

    set({ loading: true, error: undefined });

    try {
      let data: DashboardData;

      switch (user.role) {
        case "Admin":
          data = await getAdminDashboard();
          break;
        case "Owner":
          data = await getOwnerDashboard(user.id);
          break;
        case "Agent":
          data = await getAgentDashboard(user.id);
          break;
        default:
          throw new Error(`Unknown user role: ${user.role}`);
      }

      // --- Safe normalization of fields ---
      const defaultFields: DashboardData["fields"] = {
        totalFields: 0,
        booked: 0,
        notBooked: 0,
        bookingsToday: 0,
      };

      // cast to partial first to avoid TS errors
      const fields = (data.fields ?? {}) as Partial<DashboardData["fields"]>;

      data.fields = {
        totalFields: fields.totalFields ?? defaultFields.totalFields,
        booked: fields.booked ?? defaultFields.booked,
        notBooked: fields.notBooked ?? defaultFields.notBooked,
        bookingsToday: fields.bookingsToday ?? defaultFields.bookingsToday,
      };

      // --- Safe normalization of owners ---
      const owners: OwnersState | undefined = data.owners
        ? {
            total: data.owners.total ?? 0,
            approved: data.owners.approved ?? 0,
            pending: data.owners.pending ?? 0,
            rejected: data.owners.rejected ?? 0,
            pendingList: Array.isArray(data.owners.pendingList)
              ? data.owners.pendingList.map((owner: ServiceOwner) => ({
                  ...owner,
                  status: owner.status?.toLowerCase() as
                    | "pending"
                    | "approved"
                    | "rejected",
                }))
              : [],
          }
        : undefined;

      set({ data, owners, loading: false });
    } catch (err: any) {
      console.error("Dashboard fetch error:", err);
      set({
        error: err?.message || "Failed to fetch dashboard",
        loading: false,
        data: undefined,
        owners: undefined,
      });
    }
  },

  approveOwner: async (id: string) => {
    try {
      await approveOwner(id);

      // refresh dashboard so pendingList updates
      await get().fetchDashboard();
    } catch (error) {
      console.error("Approve owner failed:", error);
    }
  },

  rejectOwner: async (id: string) => {
    try {
      await rejectOwner(id);

      // refresh dashboard
      await get().fetchDashboard();
    } catch (error) {
      console.error("Reject owner failed:", error);
    }
  },
}));
