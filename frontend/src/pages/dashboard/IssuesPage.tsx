// frontend/src/pages/dashboard/AdminIssues.tsx
import { useEffect, useState } from "react";
import { IssueList } from "../../components/ui/IssueList";
import { getAllAgents, getAllIssues } from "../../api/issueApi";

export default function AdminIssues() {
  const [issues, setIssues] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);

  const fetchData = async () => {
    try {
      const [issuesData, agentsData] = await Promise.all([
        getAllIssues(),
        getAllAgents(),
      ]);
      setIssues(issuesData);
      setAgents(agentsData);
    } catch (err) {
      console.error("Failed to fetch issues or agents:", err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="p-4 dark:bg-gray-900 dark:text-gray-100 min-h-screen">
      <h1 className="text-2xl mb-4">Admin Issue Management</h1>
      <IssueList issues={issues} agents={agents} onUpdated={fetchData} />
    </div>
  );
}
