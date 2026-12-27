// frontend/src/services/issue.service.ts
import axios from "../api/baseAPI";

export const fetchIssues = async () => {
  const { data } = await axios.get("/issues");
  return data;
};
export const getIssues = () => axios.get("/issues");

export const createIssue = (data: any) => axios.post("/issues", data);

export const updateIssueStatus = async (
  id: string,
  status: string,
  agentId?: string,
) => {
  const { data } = await axios.patch(`/issues/${id}`, { status, agentId });
  return data;
};