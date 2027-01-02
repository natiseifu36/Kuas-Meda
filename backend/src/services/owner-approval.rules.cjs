function getOwnerApprovalBlockers(fields) {
  if (!Array.isArray(fields) || fields.length === 0) {
    return [{ fieldId: null, onboardingStatus: "NO_FIELDS", inspectionStatus: "NOT_INSPECTED" }];
  }

  return fields
    .filter((field) =>
      field.onboardingStatus !== "INSPECTED" ||
      field.inspections?.[0]?.status !== "PASSED"
    )
    .map((field) => ({
      fieldId: field.id,
      onboardingStatus: field.onboardingStatus || "UNKNOWN",
      inspectionStatus: field.inspections?.[0]?.status || "NOT_INSPECTED",
    }));
}

function getOwnerCompletionBlockers(owner) {
  const blockers = [];
  if (!owner?.onlineAgreementAcceptedAt || !owner?.onlineAgreementVersion) blockers.push("ONLINE_AGREEMENT_NOT_ACCEPTED");
  if (!owner?.paperAgreementSignedAt) blockers.push("PAPER_AGREEMENT_NOT_COLLECTED");
  if (!owner?.trainingCompletedAt || owner?.trainedEmployeeCount !== 2) blockers.push("OWNER_AND_TWO_EMPLOYEE_TRAINING_INCOMPLETE");
  return blockers;
}

module.exports = { getOwnerApprovalBlockers, getOwnerCompletionBlockers };
