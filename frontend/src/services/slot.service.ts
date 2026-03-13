// frontend/src/services/slot.service.ts
import api from "../api/baseAPI";
import { Slot } from "../types/slot";

export const getSlotsByDate = async (
  date: string,
  fieldId: string,
): Promise<Slot[]> => {
  const res = await api.get(`/slots?date=${date}&fieldId=${fieldId}`);
  return res.data;
};

export const bookSlot = async (slotId: string) => {
  const res = await api.post("/slots/book", { slotId });
  return res.data;
};
