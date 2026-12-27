function compareFieldInspection(submitted, verified) {
  const mismatches = [];
  if (submitted.hasFloodlights !== verified.hasFloodlights) mismatches.push("floodlight status");
  if (submitted.capacity !== verified.capacity) mismatches.push("capacity");
  if (submitted.size !== verified.size) mismatches.push("field size");
  if (submitted.openingHour !== verified.openingHour) mismatches.push("opening hour");
  if (submitted.closingHour !== verified.closingHour) mismatches.push("closing hour");
  return mismatches;
}

module.exports = { compareFieldInspection };
