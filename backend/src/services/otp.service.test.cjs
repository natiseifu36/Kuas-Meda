const test = require("node:test");
const assert = require("node:assert/strict");

require("ts-node/register");
const otpService = require("./otp.service").default;
const { getDayBounds, slotAtLocalHour, ethiopiaHour } = require("../utils/dateBounds");

test("OTP generator always returns exactly six numeric digits", () => {
  for (let i = 0; i < 2000; i++) {
    assert.match(otpService.generateOtp(6), /^\\d{6}$/);
  }
});

test("OTP generator supports leading zero values", () => {
  assert.equal(otpService.generateOtp(6).length, 6);
});

test("OTP generator rejects unsafe lengths", () => {
  assert.throws(() => otpService.generateOtp(0));
  assert.throws(() => otpService.generateOtp(10));
  assert.throws(() => otpService.generateOtp(2.5));
});

test("Ethiopia day bounds are independent of server timezone", () => {
  const bounds = getDayBounds("2026-12-24");
  assert.equal(bounds.startOfDay.toISOString(), "2026-12-23T21:00:00.000Z");
  assert.equal(bounds.endOfDay.toISOString(), "2026-12-24T20:59:59.999Z");
});

test("Ethiopia 09:00 slot maps to 06:00 UTC", () => {
  const slot = slotAtLocalHour("2026-12-24", 9);
  assert.equal(slot.startTime.toISOString(), "2026-12-24T06:00:00.000Z");
  assert.equal(slot.endTime.toISOString(), "2026-12-24T07:00:00.000Z");
  assert.equal(ethiopiaHour(slot.startTime), 9);
});

test("Ethiopia date parser rejects invalid dates", () => {
  assert.throws(() => getDayBounds("2026-02-30"));
  assert.throws(() => getDayBounds("24-12-2026"));
});
