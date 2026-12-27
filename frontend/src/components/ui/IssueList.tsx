// frontend/src/components/ui/IssueList.tsx
import { Table, Tag, Button, message } from "antd";
import { useState } from "react";
import { AssignModal } from "./AssignModal";
import { closeIssue } from "../../api/issueApi";

interface Issue {
  id: string;
  title: string;
  status: string;
  agent?: { id: string; full_name: string };
}

interface IssueListProps {
  issues: Issue[];
  agents: { id: string; full_name: string }[];
  onUpdated: () => void;
}

export function IssueList({ issues, agents, onUpdated }: IssueListProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);

  const openAssignModal = (issue: Issue) => {
    setSelectedIssue(issue);
    setModalVisible(true);
  };

  const handleClose = async (issueId: string) => {
    try {
      await closeIssue(issueId);
      message.success("Issue closed successfully");
      onUpdated();
    } catch (err) {
      message.error("Failed to close issue");
    }
  };

  const columns = [
    { title: "Title", dataIndex: "title", key: "title" },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status: string) => (
        <Tag
          color={
            status === "OPEN"
              ? "green"
              : status === "IN_PROGRESS"
                ? "orange"
                : "blue"
          }
        >
          {status}
        </Tag>
      ),
    },
    {
      title: "Agent",
      dataIndex: ["agent", "full_name"],
      key: "agent",
      render: (_: any, record: Issue) =>
        record.agent?.full_name || "Unassigned",
    },
    {
      title: "Action",
      key: "action",
      render: (_: any, record: Issue) => (
        <>
          <Button
            onClick={() => openAssignModal(record)}
            type="primary"
            style={{ marginRight: 8 }}
          >
            {record.agent ? "Reassign" : "Assign"}
          </Button>
          {record.status !== "RESOLVED" && record.agent && (
            <Button onClick={() => handleClose(record.id)} danger>
              Close
            </Button>
          )}
        </>
      ),
    },
  ];

  return (
    <>
      <Table rowKey="id" columns={columns} dataSource={issues} />
      {selectedIssue && (
        <AssignModal
          visible={modalVisible}
          onClose={() => setModalVisible(false)}
          issueId={selectedIssue.id}
          agents={agents}
          currentAgentId={selectedIssue.agent?.id}
          onAssigned={onUpdated}
        />
      )}
    </>
  );
}
