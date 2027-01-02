const test = require("node:test");
const assert = require("node:assert/strict");

require("ts-node/register");
const { findOpponentJoinCandidate, getPublicSlotState } = require("./opponent-booking.rules");

const booking = (id, overrides = {}) => ({
  id,
  status: "confirmed",
  needsOpponents: true,
  slotId: "slot-a",
  slots: [{ slotId: "slot-a" }],
  ...overrides,
});

test("first confirmed opponent-seeking booking stays joinable", () => {
  const state = getPublicSlotState([{ status: "confirmed", needsOpponents: true }], false, true);
  assert.equal(state.isBooked, false);
  assert.equal(state.isOpponentJoinable, true);
  assert.equal(state.customerCount, 1);
});

test("a normal confirmed booking is unavailable", () => {
  const state = getPublicSlotState([{ status: "confirmed", needsOpponents: false }], false, true);
  assert.equal(state.isBooked, true);
  assert.equal(state.isOpponentJoinable, false);
});

test("pending booking or OTP lock is unavailable", () => {
  assert.equal(getPublicSlotState([{ status: "pending", needsOpponents: true }], false, false).isBooked, true);
  assert.equal(getPublicSlotState([{ status: "confirmed", needsOpponents: true }], true, true).isOpponentJoinable, false);
});

test("pending reservations block a slot but are not counted as confirmed customers", () => {
  const state = getPublicSlotState([
    { status: "confirmed", needsOpponents: true },
    { status: "pending", needsOpponents: false },
  ], false, true);
  assert.equal(state.isBooked, true);
  assert.equal(state.isOpponentJoinable, false);
  assert.equal(state.customerCount, 1);
});

test("two confirmed customers make the slot fully booked and not joinable", () => {
  const state = getPublicSlotState([
    { status: "confirmed", needsOpponents: false },
    { status: "confirmed", needsOpponents: false },
  ], false, true);
  assert.equal(state.isBooked, true);
  assert.equal(state.isOpponentJoinable, false);
  assert.equal(state.customerCount, 2);
});

test("only one exact confirmed opponent booking can be joined", () => {
  const first = booking("booking-a");
  assert.equal(findOpponentJoinCandidate([[first]], ["slot-a"])?.id, "booking-a");
});

test("third customer cannot join after two bookings exist", () => {
  const first = booking("booking-a", { needsOpponents: false });
  const second = booking("booking-b", { needsOpponents: false });
  assert.equal(findOpponentJoinCandidate([[first, second]], ["slot-a"]), null);
});

test("pending bookings cannot be joined", () => {
  const pending = booking("booking-a", { status: "pending" });
  assert.equal(findOpponentJoinCandidate([[pending]], ["slot-a"]), null);
});

test("multi-slot opponent join requires the exact same complete slot range", () => {
  const first = booking("booking-a", {
    slots: [{ slotId: "slot-a" }, { slotId: "slot-b" }],
  });
  assert.equal(findOpponentJoinCandidate([[first], [first]], ["slot-a", "slot-b"])?.id, "booking-a");
  assert.equal(findOpponentJoinCandidate([[first]], ["slot-a"]), null);
  assert.equal(findOpponentJoinCandidate([[first], []], ["slot-a", "slot-b"]), null);
});
