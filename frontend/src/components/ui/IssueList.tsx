import { Table, Tag, Button, message, Typography } from "antd";
import { useState } from "react";
import { AssignModal } from "./AssignModal";
import { closeIssue } from "../../api/issueApi";

interface Issue {
  id: string;
  title: string;
  description?: string;
  reporterEmail?: string | null;
  reporterPhone?: string | null;
  category?: string | null;
  status: string;
  createdAt?: string;
  agent?: { id: string; full_name: string } | null;
  field?: { field_name?: string } | null;
}
interface IssueListProps {
  issues: Issue[];
  agents: { id: string; full_name: string }[];
  onUpdated: () => void;
  canManage?: boolean;
  canResolve?: boolean;
  canResolveSystem?: boolean;
}

export function IssueList({ issues, agents, onUpdated, canManage = false, canResolve = false, canResolveSystem = false }: IssueListProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);

  const handleClose = async (issueId: string) => {
    try {
      await closeIssue(issueId);
      message.success("Issue marked as resolved.");
      onUpdated();
    } catch (err: any) {
      message.error(err?.response?.data?.message || "Failed to resolve issue.");
    }
  };

  const columns: any[] = [
    { title: "Issue", dataIndex: "title", key: "title", render: (value: string, record: Issue) => (
      <div><Typography.Text strong>{value}</Typography.Text>
        {record.description && <Typography.Paragraph type="secondary" ellipsis={{ rows: 2, expandable: true }}>{record.description}</Typography.Paragraph>}
      </div>
    )},
    { title: "Field", key: "field", render: (_: unknown, record: Issue) => record.field?.field_name || "—" },
    { title: "Category", dataIndex: "category", key: "category", render: (value?: string | null) => value === "technical" ? "System / Platform" : value ? value[0].toUpperCase() + value.slice(1) : "General" },
    { title: "Reporter contact", key: "reporter", render: (_: unknown, record: Issue) => (
      <div><div>{record.reporterEmail || "No email"}</div><Typography.Text type="secondary">{record.reporterPhone || "No phone"}</Typography.Text></div>
    )},
    { title: "Status", dataIndex: "status", key: "status", render: (status: string) => (
      <Tag color={status === "OPEN" ? "green" : status === "IN_PROGRESS" ? "orange" : "blue"}>{status?.replaceAll("_", " ")}</Tag>
    )},
    { title: "Assigned agent", key: "agent", render: (_: unknown, record: Issue) => record.agent?.full_name || "Unassigned" },
    ...((canManage || canResolve || canResolveSystem) ? [{
      title: "Actions",
      key: "actions",
      render: (_: unknown, record: Issue) => (
        <>
          {canManage && record.category === "technical" && <Button type="primary" size="small" onClick={() => { setSelectedIssue(record); setModalVisible(true); }}>
            {record.agent ? "Reassign" : "Assign"}
          </Button>}
          {record.status !== "RESOLVED" && (canManage || (canResolve && record.category !== "technical") || (canResolveSystem && record.category === "technical")) && <Button danger size="small" className="ml-2" onClick={() => void handleClose(record.id)}>Resolve</Button>}
        </>
      ),
    }] : []),
  ];

  return (
    <>
      <Table rowKey="id" columns={columns} dataSource={issues} pagination={{ pageSize: 10 }}
        locale={{ emptyText: "No issues to display." }} scroll={{ x: true }} />
      {canManage && selectedIssue && (
        <AssignModal visible={modalVisible} onClose={() => setModalVisible(false)}
          issueId={selectedIssue.id} agents={agents} currentAgentId={selectedIssue.agent?.id}
          onAssigned={() => { setModalVisible(false); onUpdated(); }} />
      )}
    </>
  );
}
