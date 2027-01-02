// frontend/src/api/issueApi.ts
import baseApi from "./baseAPI";

// Fetch all issues
export const getAllIssues = async (fieldSlug?: string) => {
  const response = await baseApi.get("/issues/list", { params: fieldSlug ? { fieldSlug } : undefined });
  return response.data;
};

// Fetch all agents
export const getAllAgents = async () => {
  const response = await baseApi.get("/issues/agents");
  return response.data;
};

// Assign or reassign an issue to an agent
export const assignIssue = async (issueId: string, agentId: string) => {
  const response = await baseApi.post(`/issues/assign/${issueId}`, {
    agentId,
  });
  return response.data;
};

// Close/resolve an issue
export const closeIssue = async (issueId: string) => {
  const response = await baseApi.post(`/issues/resolve/${issueId}`);
  return response.data;
};

// Create a new issue (used by users)
export const createIssue = async (data: any) => {
  const response = await baseApi.post("/issues/create", data);
  return response.data;
};
