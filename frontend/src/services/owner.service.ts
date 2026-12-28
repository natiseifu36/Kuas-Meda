// frontend/src/services/owner.service.ts
import baseApi from "../api/baseAPI";

export interface OwnerField {
  id: string;
  field_name: string;
  field_location: string;
  hasFloodlights: boolean;
  capacity: number | null;
  size: number;
  onboardingStatus: string;
  assignedAgent: { id: string; full_name: string } | null;
  inspections: Array<{
    id: string;
    status: string;
    inspectedAt: string;
    discrepancyNotes?: string | null;
    verifiedHasFloodlights?: boolean;
    verifiedCapacity?: number;
    verifiedSize?: number;
    verifiedOpeningHour?: number;
    verifiedClosingHour?: number;
    agent?: { id: string; full_name: string };
  }>;
}

export interface OwnerField {
  id: string;
  field_name: string;
  field_location: string;
  hasFloodlights: boolean;
  capacity: number | null;
  size: number;
  onboardingStatus: string;
  assignedAgent: { id: string; full_name: string } | null;
  inspections: Array<{ status: string; inspectedAt: string; discrepancyNotes?: string | null }>;
}

export interface Owner {
  id: string;
  full_name: string;
  createdAt: string;
  approval: "pending" | "approved" | "rejected";
  inspectionVerifiedAt: string | null;
  agreementAcceptedAt: string | null;
  fields: OwnerField[];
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

export const assignFieldInspectionAgent = async (fieldId: string, agentId: string): Promise<void> => {
  await baseApi.patch(`/admin/fields/${fieldId}/inspection/assign`, { agentId });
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
