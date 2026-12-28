const test = require("node:test");
const assert = require("node:assert/strict");
const { getOwnerApprovalBlockers, getOwnerCompletionBlockers } = require("./owner-approval.rules.cjs");

test("allows owner approval only when every field is currently inspected and latest inspection passed", () => {
  const fields = [
    { id: "field-a", onboardingStatus: "INSPECTED", inspections: [{ status: "PASSED" }] },
    { id: "field-b", onboardingStatus: "INSPECTED", inspections: [{ status: "PASSED" }] },
  ];
  assert.deepEqual(getOwnerApprovalBlockers(fields), []);
});

test("blocks owner approval when a field was edited after its previous passing inspection", () => {
  const fields = [
    { id: "field-a", onboardingStatus: "PENDING_INSPECTION", inspections: [{ status: "PASSED" }] },
  ];
  assert.deepEqual(getOwnerApprovalBlockers(fields), [
    { fieldId: "field-a", onboardingStatus: "PENDING_INSPECTION", inspectionStatus: "PASSED" },
  ]);
});

test("blocks owner approval when the latest inspection failed or needs changes", () => {
  const fields = [
    { id: "field-a", onboardingStatus: "CHANGES_REQUIRED", inspections: [{ status: "CHANGES_REQUIRED" }] },
  ];
  assert.deepEqual(getOwnerApprovalBlockers(fields), [
    { fieldId: "field-a", onboardingStatus: "CHANGES_REQUIRED", inspectionStatus: "CHANGES_REQUIRED" },
  ]);
});

test("blocks owners with no registered fields", () => {
  assert.deepEqual(getOwnerApprovalBlockers([]), [
    { fieldId: null, onboardingStatus: "NO_FIELDS", inspectionStatus: "NOT_INSPECTED" },
  ]);
});

test("allows final owner approval when online agreement, paper signature and training are complete", () => {
  assert.deepEqual(getOwnerCompletionBlockers({
    onlineAgreementAcceptedAt: new Date(),
    onlineAgreementVersion: "1.0",
    paperAgreementSignedAt: new Date(),
    trainingCompletedAt: new Date(),
    trainedEmployeeCount: 2,
  }), []);
});

test("blocks final approval when the online agreement is missing", () => {
  assert.deepEqual(getOwnerCompletionBlockers({
    paperAgreementSignedAt: new Date(),
    trainingCompletedAt: new Date(),
    trainedEmployeeCount: 2,
  }), ["ONLINE_AGREEMENT_NOT_ACCEPTED"]);
});

test("blocks final approval when paper signature or two-employee training is incomplete", () => {
  assert.deepEqual(getOwnerCompletionBlockers({
    onlineAgreementAcceptedAt: new Date(),
    onlineAgreementVersion: "1.0",
    paperAgreementSignedAt: null,
    trainingCompletedAt: new Date(),
    trainedEmployeeCount: 1,
  }), ["PAPER_AGREEMENT_NOT_COLLECTED", "OWNER_AND_TWO_EMPLOYEE_TRAINING_INCOMPLETE"]);
});
