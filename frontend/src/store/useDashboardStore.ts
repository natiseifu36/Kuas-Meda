// frontend/src/store/useDashboardStore.ts
import { create } from "zustand";
import { useLocation } from "react-router-dom";
import {
  getAdminDashboard,
  getOwnerDashboard,
  getAgentDashboard,
  DashboardData,
} from "../services/dashboard.service";
import { useLoginStore } from "./loginStore";

export interface OwnersCounts {
  total: number;
  approved: number;
  pending: number;
  rejected: number;
}

interface DashboardState {
  data?: DashboardData;
  ownersCounts?: OwnersCounts; // only counts, no pendingList
  loading: boolean;
  error?: string;
  fetchDashboard: (fieldSlug?: string) => Promise<void>;
}

export const useDashboardStore = create<DashboardState>((set, get) => ({
  data: undefined,
  ownersCounts: undefined,
  loading: false,
  error: undefined,

  fetchDashboard: async (fieldSlug?: string) => {
    const user = useLoginStore.getState().user;

    if (!user) {
      set({
        error: "No user logged in",
        data: undefined,
        ownersCounts: undefined,
      });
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
          data = await getOwnerDashboard(user.id, fieldSlug);
          break;
        case "Agent":
          data = await getAgentDashboard(user.id);
          break;
        default:
          throw new Error(`Unknown user role: ${user.role}`);
      }

      // --- Normalize fields safely ---
      const defaultFields: DashboardData["fields"] = {
        totalFields: 0,
        registeredToday: 0,
        unRegisteredToday: 0,
        booked: 0,
        notBooked: 0,
      };

      const fields = (data.fields ?? {}) as Partial<DashboardData["fields"]>;

      data.fields = {
        totalFields: fields.totalFields ?? defaultFields.totalFields,
        registeredToday:
          fields.registeredToday ?? defaultFields.registeredToday,
        unRegisteredToday:
          fields.unRegisteredToday ?? defaultFields.unRegisteredToday,
        booked: fields.booked ?? defaultFields.booked,
        notBooked: fields.notBooked ?? defaultFields.notBooked,
      };

      // --- Extract owner counts only (no pending list) ---
      const ownersCounts: OwnersCounts | undefined = data.owners
        ? {
            total: data.owners.total ?? 0,
            approved: data.owners.approved ?? 0,
            pending: data.owners.pending ?? 0,
            rejected: data.owners.rejected ?? 0,
          }
        : undefined;

      set({ data, ownersCounts, loading: false });
    } catch (err: any) {
      console.error("Dashboard fetch error:", err);
      set({
        error: err?.message || "Failed to fetch dashboard",
        loading: false,
        data: undefined,
        ownersCounts: undefined,
      });
    }
  },
}));
