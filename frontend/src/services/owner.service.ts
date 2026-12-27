// frontend/src/services/owner.service.ts
import baseApi from "../api/baseAPI";

export interface Owner {
  id: string;
  full_name: string;
  createdAt: string;
  approval: "pending" | "approved" | "rejected";
  inspectionVerifiedAt: string | null;
  agreementAcceptedAt: string | null;
}

export interface ApprovedOwner {
  id: string;
  full_name: string;
}

export const getPendingOwners = async (): Promise<Owner[]> => {
  const response = await baseApi.get<Owner[]>("/admin/owners/pending");
  return response.data;
};

export const getApprovedOwners = async (): Promise<ApprovedOwner[]> => {
  const response = await baseApi.get<ApprovedOwner[]>("/admin/owners/approved");
  return response.data;
};

export const markOwnerInspection = async (ownerId: string): Promise<void> => {
  await baseApi.patch(`/admin/owners/${ownerId}/inspection`);
};

export const recordOwnerAgreement = async (ownerId: string): Promise<void> => {
  await baseApi.patch(`/admin/owners/${ownerId}/agreement`);
};

export const approveOwner = async (ownerId: string): Promise<void> => {
  await baseApi.post(`/admin/owners/${ownerId}/approve`);
};

export const rejectOwner = async (ownerId: string): Promise<void> => {
  await baseApi.post(`/admin/owners/${ownerId}/reject`);
};
