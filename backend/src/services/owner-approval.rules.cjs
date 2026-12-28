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

module.exports = { getOwnerApprovalBlockers };
