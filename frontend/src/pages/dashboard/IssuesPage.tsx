import { useCallback, useEffect, useState } from "react";
import { Alert, Spin, Typography, message } from "antd";
import { IssueList } from "../../components/ui/IssueList";
import { getAllAgents, getAllIssues } from "../../api/issueApi";
import { useLoginStore } from "../../store/loginStore";
import { useParams } from "react-router-dom";

interface AgentOption { id: string; full_name: string; }
interface IssueRecord {
  id: string;
  title: string;
  description?: string;
  status: string;
  agent?: { id: string; full_name: string } | null;
  field?: { field_name?: string } | null;
  createdAt?: string;
}

export default function IssuesPage() {
  const { fieldSlug } = useParams<{ fieldSlug?: string }>();
  const user = useLoginStore((state) => state.user);
  const isOwner = user?.role === "Owner";
  const isAgent = user?.role === "Agent";
  const isAdmin = user?.role === "Admin";
  const [issues, setIssues] = useState<IssueRecord[]>([]);
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const issueData = await getAllIssues(isOwner ? fieldSlug : undefined);
      if (!Array.isArray(issueData)) throw new Error("Unexpected issues response.");
      setIssues(issueData);
      if (isAdmin) {
        const agentData = await getAllAgents();
        setAgents(Array.isArray(agentData) ? agentData : []);
      } else {
        setAgents([]);
      }
    } catch (err: any) {
      const detail = err?.response?.data?.message || err?.message || "Failed to load issues.";
      setError(detail);
      message.error(detail);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, isOwner, fieldSlug]);

  useEffect(() => { void fetchData(); }, [fetchData]);

  return (
    <div className="p-4 min-h-full">
      <Typography.Title level={2}>{isAdmin ? "Issue Management" : isOwner ? "Field Issues" : "System Issues"}</Typography.Title>
      <Typography.Paragraph type="secondary">
        {isAdmin ? "Assign agents only to system/platform issues. Ordinary field and booking issues are handled by field owners." : isOwner ? "Manage customer and booking issues for this field. System issues are handled by Kuas-Meda support." : "View assigned system/platform issues."}
      </Typography.Paragraph>
      {error && <Alert className="mb-4" type="error" showIcon message="Could not load issues" description={error} />}
      {loading ? <div className="py-10 text-center"><Spin size="large" /></div> : (
        <IssueList issues={issues} agents={agents} onUpdated={() => void fetchData()} canManage={isAdmin} canResolve={isOwner} canResolveSystem={isAgent} />
      )}
    </div>
  );
}
