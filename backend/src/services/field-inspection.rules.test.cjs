const test = require("node:test");
const assert = require("node:assert/strict");
const { compareFieldInspection } = require("./field-inspection.rules.cjs");

const submitted = {
  hasFloodlights: true,
  hasShower: true,
  hasLockerRoom: false,
  capacity: 6,
  size: 5,
  openingHour: 8,
  closingHour: 23,
};

test("passes when every inspected facility detail matches registration", () => {
  assert.deepEqual(compareFieldInspection(submitted, { ...submitted }), []);
});

test("detects shower and locker room mismatches", () => {
  assert.deepEqual(
    compareFieldInspection(submitted, { ...submitted, hasShower: false, hasLockerRoom: true }),
    ["shower availability", "locker room availability"],
  );
});

test("detects floodlight mismatch", () => {
  assert.deepEqual(
    compareFieldInspection(submitted, { ...submitted, hasFloodlights: false }),
    ["floodlight status"],
  );
});

test("detects multiple facility mismatches", () => {
  assert.deepEqual(
    compareFieldInspection(submitted, { ...submitted, capacity: 8, size: 7, closingHour: 21 }),
    ["capacity", "field size", "closing hour"],
  );
});

test("does not treat null submitted capacity as a verified capacity", () => {
  assert.deepEqual(
    compareFieldInspection({ ...submitted, capacity: null }, { ...submitted }),
    ["capacity"],
  );
});
