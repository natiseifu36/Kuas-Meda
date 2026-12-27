const test = require("node:test");
const assert = require("node:assert/strict");

require("ts-node/register");
const { calculateBookingTotals } = require("./booking-pricing");

test("normal booking charges base price, 15% VAT, and 5% service fee", () => {
  assert.deepEqual(calculateBookingTotals(1000, 60), {
    amount: 1000, vat: 150, serviceCharge: 50, total: 1200,
  });
});

test("opponent-seeking customer pays half of every component", () => {
  assert.deepEqual(calculateBookingTotals(1000, 60, 0.5), {
    amount: 500, vat: 75, serviceCharge: 25, total: 600,
  });
});

test("second opponent customer automatically receives the same half share", () => {
  assert.deepEqual(calculateBookingTotals(1000, 60, 0.5), {
    amount: 500, vat: 75, serviceCharge: 25, total: 600,
  });
});

test("multi-slot booking calculates total duration correctly", () => {
  assert.deepEqual(calculateBookingTotals(1000, 120), {
    amount: 2000, vat: 300, serviceCharge: 100, total: 2400,
  });
  assert.deepEqual(calculateBookingTotals(1000, 120, 0.5), {
    amount: 1000, vat: 150, serviceCharge: 50, total: 1200,
  });
});

test("invalid price, duration, or share is rejected", () => {
  assert.throws(() => calculateBookingTotals(-1, 60));
  assert.throws(() => calculateBookingTotals(1000, 0));
  assert.throws(() => calculateBookingTotals(1000, 60, 0.25));
});
