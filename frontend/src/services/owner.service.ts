// frontend/src/services/owner.service.ts
import baseApi from "../api/baseAPI";

export interface Owner {
  id: string;
  full_name: string;
  createdAt: string;
  approval: "pending" | "approved" | "rejected";
}

export const getPendingOwners = async (): Promise<Owner[]> => {
  const response = await baseApi.get<Owner[]>("/admin/owners/pending");
  return response.data; // this is already an array
};

export const approveOwner = async (ownerId: string): Promise<void> => {
  await baseApi.post(`/admin/owners/${ownerId}/approve`);
};

export const rejectOwner = async (ownerId: string): Promise<void> => {
  await baseApi.post(`/admin/owners/${ownerId}/reject`);
};
