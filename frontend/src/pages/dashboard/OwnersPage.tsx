// frontend/src/pages/dashboard/OwnersPage.tsx
import React, { useEffect } from "react";
import { Alert, Button, Space, Table, Tag, message } from "antd";
import { Link } from "react-router-dom";
import { useOwnerStore } from "../../store/useOwnerStore";
import { Owner } from "../../services/owner.service";

export default function OwnersPage() {
  const {
    pendingOwners, fetchPendingOwners, markInspection, recordAgreement,
    approveOwner, rejectOwner, loading, error,
  } = useOwnerStore();

  useEffect(() => { void fetchPendingOwners(); }, [fetchPendingOwners]);

  const runAction = async (action: () => Promise<void>, success: string) => {
    try {
      await action();
      message.success(success);
    } catch (err: any) {
      message.error(err?.message || "Action failed");
    }
  };

  const columns = [
    { title: "Name", dataIndex: "full_name", key: "full_name" },
    {
      title: "Registered",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (value: string) => new Date(value).toLocaleDateString(),
    },
    {
      title: "Physical inspection",
      key: "inspection",
      render: (_: unknown, owner: Owner) => owner.inspectionVerifiedAt
        ? <Tag color="green">Verified</Tag>
        : <Tag color="orange">Not verified</Tag>,
    },
    {
      title: "Signed agreement",
      key: "agreement",
      render: (_: unknown, owner: Owner) => owner.agreementAcceptedAt
        ? <Tag color="green">Recorded</Tag>
        : <Tag color="orange">Not recorded</Tag>,
    },
    {
      title: "Actions",
      key: "actions",
      render: (_: unknown, owner: Owner) => {
        const ready = Boolean(owner.inspectionVerifiedAt && owner.agreementAcceptedAt);
        return (
          <Space wrap>
            <Button size="small" disabled={loading || Boolean(owner.inspectionVerifiedAt)}
              onClick={() => void runAction(() => markInspection(owner.id), "Inspection recorded")}>
              Mark inspected
            </Button>
            <Button size="small" disabled={loading || Boolean(owner.agreementAcceptedAt)}
              onClick={() => void runAction(() => recordAgreement(owner.id), "Signed agreement recorded")}>
              Record signed agreement
            </Button>
            <Button size="small" type="primary" disabled={loading || !ready}
              onClick={() => void runAction(() => approveOwner(owner.id), "Owner approved")}>
              Approve
            </Button>
            <Button size="small" danger disabled={loading}
              onClick={() => void runAction(() => rejectOwner(owner.id), "Owner rejected")}>
              Reject
            </Button>
          </Space>
        );
      },
    },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Owner Applications</h1>
      <Link to="/dashboard" className="text-blue-500 mb-4 inline-block">← Back to Dashboard</Link>
      {error && <Alert className="mb-4" type="error" showIcon message={error} />}
      <Table rowKey="id" columns={columns} dataSource={pendingOwners} loading={loading}
        locale={{ emptyText: "No pending owner applications" }} pagination={{ pageSize: 8 }} />
      <p className="text-sm text-gray-500 mt-3">
        Approval is enabled only after an Admin records the completed physical inspection and the owner's signed agreement.
      </p>
    </div>
  );
}
