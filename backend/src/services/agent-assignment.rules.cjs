function findNearestAgentId(latitude, longitude, agents) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !Array.isArray(agents) || agents.length === 0) return null;
  const radians = (value) => value * Math.PI / 180;
  const distance = (agent) => {
    if (!Number.isFinite(agent.agentLatitude) || !Number.isFinite(agent.agentLongitude)) return Number.POSITIVE_INFINITY;
    const dLat = radians(agent.agentLatitude - latitude);
    const dLon = radians(agent.agentLongitude - longitude);
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(radians(latitude)) * Math.cos(radians(agent.agentLatitude)) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };
  const sorted = agents
    .filter((agent) => agent.agentAvailableForInspections !== false)
    .map((agent) => ({ id: agent.id, distance: distance(agent) }))
    .filter((agent) => Number.isFinite(agent.distance))
    .sort((a, b) => a.distance - b.distance);
  return sorted[0]?.id ?? null;
}

module.exports = { findNearestAgentId };
