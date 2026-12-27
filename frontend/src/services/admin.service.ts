// frontend/src/services/admin.service.ts
import { approveOwner, rejectOwner } from "../api/adminApi";

export const approveOwnerService = async (id: string) => {
  return approveOwner(id);
};

export const rejectOwnerService = async (id: string) => {
  return rejectOwner(id);
};
