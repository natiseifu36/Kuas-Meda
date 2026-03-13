// frontend/src/components/ui/IssueTable.tsx
import React, { useState } from "react";
import { Table, Tag, Button, Modal, Select } from "antd";
import { updateIssueStatus } from "../../services/issue.service";

interface Issue {
  id: string;
  title: string;
  description: string;
  status: string;
  field?: { field_name: string };
  user?: { full_name: string };
  agent?: { full_name: string };
  createdAt: string;
}

interface Props {
  issues: Issue[];
  userRole: string;
}

const IssueTable: React.FC<Props> = ({ issues, userRole }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);

  const handleUpdate = async (status: string) => {
    if (!selectedIssue) return;
    await updateIssueStatus(selectedIssue.id, status);
    setModalVisible(false);
    window.location.reload(); // simple refresh, can optimize with state update
  };

  const columns: any[] = [
    { title: "Title", dataIndex: "title", key: "title" },
    {
      title: "Description",
      dataIndex: "description",
      key: "description",
      render: (text: string) => text.slice(0, 50) + "...",
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status: string) => (
        <Tag color={status === "resolved" ? "green" : "red"}>{status}</Tag>
      ),
    },
    { title: "Field", dataIndex: ["field", "field_name"], key: "field" },
    { title: "Submitted By", dataIndex: ["user", "full_name"], key: "user" },
    ...(userRole === "Admin"
      ? [
          {
            title: "Assigned Agent",
            dataIndex: ["agent", "full_name"],
            key: "agent",
          },
        ]
      : []),
    {
      title: "Created At",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date: string) => new Date(date).toLocaleString(),
    },
    {
      title: "Actions",
      key: "actions",
      render: (_: any, record: Issue) => (
        <Button
          onClick={() => {
            setSelectedIssue(record);
            setModalVisible(true);
          }}
        >
          Update
        </Button>
      ),
    },
  ];

  return (
    <>
      <Table columns={columns} dataSource={issues} rowKey="id" />

      <Modal
        open={modalVisible}
        title="Update Issue Status"
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Select
          defaultValue={selectedIssue?.status}
          style={{ width: "100%" }}
          onChange={handleUpdate}
        >
          <Select.Option value="open">Open</Select.Option>
          <Select.Option value="resolved">Resolved</Select.Option>
        </Select>
      </Modal>
    </>
  );
};

export default IssueTable;