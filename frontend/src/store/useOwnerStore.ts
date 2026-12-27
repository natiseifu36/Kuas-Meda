import { create } from "zustand";
import {
  getPendingOwners,
  approveOwner as approveOwnerAPI,
  rejectOwner as rejectOwnerAPI,
  markOwnerInspection as markOwnerInspectionAPI,
  recordOwnerAgreement as recordOwnerAgreementAPI,
  Owner,
} from "../services/owner.service";

interface OwnerStoreState {
  pendingOwners: Owner[];
  loading: boolean;
  error?: string;
  fetchPendingOwners: () => Promise<void>;
  markInspection: (ownerId: string) => Promise<void>;
  recordAgreement: (ownerId: string) => Promise<void>;
  approveOwner: (ownerId: string) => Promise<void>;
  rejectOwner: (ownerId: string) => Promise<void>;
}

export const useOwnerStore = create<OwnerStoreState>((set) => ({
  pendingOwners: [],
  loading: false,
  error: undefined,

  fetchPendingOwners: async () => {
    set({ loading: true, error: undefined });
    try {
      const data = await getPendingOwners();
      set({ pendingOwners: data, loading: false });
    } catch (err: any) {
      set({ error: err?.response?.data?.message || err?.message || "Failed to fetch pending owners", loading: false });
    }
  },

  markInspection: async (ownerId) => {
    set({ loading: true, error: undefined });
    try {
      await markOwnerInspectionAPI(ownerId);
      const pendingOwners = await getPendingOwners();
      set({ pendingOwners, loading: false });
    } catch (err: any) {
      const message = err?.response?.data?.message || err?.message || "Failed to record inspection";
      set({ error: message, loading: false });
      throw new Error(message);
    }
  },

  recordAgreement: async (ownerId) => {
    set({ loading: true, error: undefined });
    try {
      await recordOwnerAgreementAPI(ownerId);
      const pendingOwners = await getPendingOwners();
      set({ pendingOwners, loading: false });
    } catch (err: any) {
      const message = err?.response?.data?.message || err?.message || "Failed to record agreement";
      set({ error: message, loading: false });
      throw new Error(message);
    }
  },

  approveOwner: async (ownerId) => {
    set({ loading: true, error: undefined });
    try {
      await approveOwnerAPI(ownerId);
      const pendingOwners = await getPendingOwners();
      set({ pendingOwners, loading: false });
    } catch (err: any) {
      const message = err?.response?.data?.message || err?.message || "Failed to approve owner";
      set({ error: message, loading: false });
      throw new Error(message);
    }
  },

  rejectOwner: async (ownerId) => {
    set({ loading: true, error: undefined });
    try {
      await rejectOwnerAPI(ownerId);
      const pendingOwners = await getPendingOwners();
      set({ pendingOwners, loading: false });
    } catch (err: any) {
      const message = err?.response?.data?.message || err?.message || "Failed to reject owner";
      set({ error: message, loading: false });
      throw new Error(message);
    }
  },
}));
