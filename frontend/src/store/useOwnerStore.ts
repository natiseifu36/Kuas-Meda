import { create } from "zustand";
import {
  getPendingOwners,
  approveOwner as approveOwnerAPI,
  rejectOwner as rejectOwnerAPI,
  Owner,
} from "../services/owner.service";

interface OwnerStoreState {
  pendingOwners: Owner[];
  loading: boolean;
  error?: string;
  fetchPendingOwners: () => Promise<void>;
  approveOwner: (ownerId: string) => Promise<void>;
  rejectOwner: (ownerId: string) => Promise<void>;
}

export const useOwnerStore = create<OwnerStoreState>((set, get) => ({
  pendingOwners: [],
  loading: false,
  error: undefined,

  fetchPendingOwners: async () => {
    set({ loading: true, error: undefined });
    try {
      const data = await getPendingOwners();
      set({ pendingOwners: data, loading: false }); // directly use the array
    } catch (err: any) {
      console.error("Fetch pending owners error:", err);
      set({
        error: err?.message || "Failed to fetch pending owners",
        loading: false,
      });
    }
  },

  approveOwner: async (ownerId: string) => {
    try {
      await approveOwnerAPI(ownerId);
      set((state) => ({
        pendingOwners: state.pendingOwners.filter((o) => o.id !== ownerId),
      }));
    } catch (err) {
      console.error("Approve owner failed:", err);
    }
  },

  rejectOwner: async (ownerId: string) => {
    try {
      await rejectOwnerAPI(ownerId);
      set((state) => ({
        pendingOwners: state.pendingOwners.filter((o) => o.id !== ownerId),
      }));
    } catch (err) {
      console.error("Reject owner failed:", err);
    }
  },
}));
