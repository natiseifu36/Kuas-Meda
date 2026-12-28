const test = require("node:test");
const assert = require("node:assert/strict");
const { findNearestAgentId } = require("./agent-assignment.rules.cjs");

test("assigns the closest approved agent by field coordinates", () => {
  const agents = [
    { id: "far", agentLatitude: 9.5, agentLongitude: 39.5 },
    { id: "near", agentLatitude: 8.99, agentLongitude: 38.76 },
  ];
  assert.equal(findNearestAgentId(8.98, 38.75, agents), "near");
});

test("ignores agents without valid coordinates", () => {
  const agents = [
    { id: "unlocated", agentLatitude: null, agentLongitude: null },
    { id: "located", agentLatitude: 8.98, agentLongitude: 38.75 },
  ];
  assert.equal(findNearestAgentId(8.98, 38.75, agents), "located");
});

test("leaves assignment pending when field coordinates or agents are unavailable", () => {
  assert.equal(findNearestAgentId(null, null, [{ id: "a", agentLatitude: 8, agentLongitude: 38 }]), null);
  assert.equal(findNearestAgentId(8, 38, []), null);
});
