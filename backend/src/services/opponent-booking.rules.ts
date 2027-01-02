export interface OpponentBookingShape {
  id: string;
  status: string;
  needsOpponents: boolean;
  slotId: string;
  slots: Array<{ slotId: string }>;
}

/** Returns the only booking that can accept one opposing customer for this exact slot range. */
export function findOpponentJoinCandidate(
  bookingsBySlot: OpponentBookingShape[][],
  selectedSlotIds: string[],
): OpponentBookingShape | null {
  if (!bookingsBySlot.length || !selectedSlotIds.length) return null;
  const first = bookingsBySlot[0].length === 1 ? bookingsBySlot[0][0] : null;
  if (!first || first.status !== "confirmed" || !first.needsOpponents) return null;
  if (!bookingsBySlot.every((bookings) => bookings.length === 1 && bookings[0].id === first.id)) return null;

  const bookedSlotIds = [...new Set([first.slotId, ...first.slots.map((slot) => slot.slotId)])].sort();
  const requestedSlotIds = [...new Set(selectedSlotIds)].sort();
  if (bookedSlotIds.length !== requestedSlotIds.length ||
      bookedSlotIds.some((id, index) => id !== requestedSlotIds[index])) return null;
  return first;
}

/** Central availability rule: only one confirmed opponent-seeking booking is joinable. */
export function getPublicSlotState(
  activeBookings: Array<{ status: string; needsOpponents: boolean }>,
  hasActiveLock: boolean,
  hasSlotMarker: boolean,
) {
  const isOpponentJoinable = !hasActiveLock &&
    activeBookings.length === 1 &&
    activeBookings[0].status === "confirmed" &&
    activeBookings[0].needsOpponents;
  const isBooked = hasActiveLock ||
    activeBookings.some((booking) => booking.status === "pending") ||
    (activeBookings.some((booking) => booking.status === "confirmed") && !isOpponentJoinable) ||
    (hasSlotMarker && !isOpponentJoinable);
  const customerCount = activeBookings.filter((booking) => booking.status === "confirmed").length;
  return { isBooked, isOpponentJoinable, customerCount };
}
