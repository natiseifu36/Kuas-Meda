import React, { useCallback, useEffect, useState } from "react";
import { Alert, Button, Select, Space, Table, Tag, message, Typography } from "antd";
import { Link } from "react-router-dom";
import { useOwnerStore } from "../../store/useOwnerStore";
import { Owner, assignFieldInspectionAgent } from "../../services/owner.service";
import baseAPI from "../../api/baseAPI";

interface AgentOption { id: string; full_name: string; email: string; }

export default function OwnersPage() {
  const {
    pendingOwners, fetchPendingOwners, approveOwner, rejectOwner, loading, error,
  } = useOwnerStore();
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [selectedAgents, setSelectedAgents] = useState<Record<string, string>>({});
  const [assigningField, setAssigningField] = useState<string | null>(null);

  const loadAgents = useCallback(async () => {
    try {
      const response = await baseAPI.get<AgentOption[]>("/admin/agents");
      setAgents(response.data);
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed to load agents");
    }
  }, []);

  useEffect(() => {
    void fetchPendingOwners();
    void loadAgents();
  }, [fetchPendingOwners, loadAgents]);

  const runAction = async (action: () => Promise<void>, success: string) => {
    try {
      await action();
      message.success(success);
      await fetchPendingOwners();
    } catch (err: any) {
      message.error(err?.message || "Action failed");
    }
  };

  const assignAgent = async (fieldId: string, currentAgentId?: string) => {
    const agentId = selectedAgents[fieldId] || currentAgentId;
    if (!agentId) {
      message.warning("Select an agent first.");
      return;
    }
    setAssigningField(fieldId);
    try {
      await assignFieldInspectionAgent(fieldId, agentId);
      message.success("Agent assigned to field.");
      await fetchPendingOwners();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Could not assign agent.");
    } finally {
      setAssigningField(null);
    }
  };

  const fieldColumns = [
    { title: "Field", dataIndex: "field_name", key: "field_name" },
    { title: "Location", dataIndex: "field_location", key: "field_location" },
    { title: "Capacity", dataIndex: "capacity", key: "capacity", render: (value: number | null) => value ?? "Missing" },
    { title: "Floodlights", dataIndex: "hasFloodlights", key: "hasFloodlights", render: (value: boolean) => value ? "Yes" : "No" },
    { title: "Shower", dataIndex: "hasShower", key: "hasShower", render: (value: boolean) => value ? "Yes" : "No" },
    { title: "Locker Room", dataIndex: "hasLockerRoom", key: "hasLockerRoom", render: (value: boolean) => value ? "Yes" : "No" },
    { title: "Inspection", dataIndex: "onboardingStatus", key: "onboardingStatus", render: (value: string) => {
      const color = value === "INSPECTED" ? "green" : value === "CHANGES_REQUIRED" ? "orange" : "blue";
      return <Tag color={color}>{value.replaceAll("_", " ")}</Tag>;
    }},
    { title: "Inspection history", key: "inspectionHistory", render: (_: unknown, field: Owner["fields"][number]) => (
      <Space direction="vertical" size={4}>
        {field.inspections?.length ? field.inspections.map((inspection) => (
          <div key={inspection.id}>
            <div>
              <Tag color={inspection.status === "PASSED" ? "green" : inspection.status === "CHANGES_REQUIRED" ? "orange" : "red"}>
                {inspection.status.replaceAll("_", " ")}
              </Tag>
              <Typography.Text type="secondary">
                {new Date(inspection.inspectedAt).toLocaleString()} · {inspection.agent?.full_name || "Agent"}
              </Typography.Text>
            </div>
            <Typography.Text type="secondary">
              Floodlights: {inspection.verifiedHasFloodlights ? "Yes" : "No"} · Shower: {inspection.verifiedHasShower ? "Yes" : "No"} · Locker room: {inspection.verifiedHasLockerRoom ? "Yes" : "No"} · Capacity: {inspection.verifiedCapacity} · Size: {inspection.verifiedSize} · Hours: {String(inspection.verifiedOpeningHour).padStart(2, "0")}:00–{String(inspection.verifiedClosingHour).padStart(2, "0")}:00
            </Typography.Text>
            {inspection.discrepancyNotes && <Typography.Text>{inspection.discrepancyNotes}</Typography.Text>}
          </div>
        )) : <Typography.Text type="secondary">No inspection attempts yet</Typography.Text>}
      </Space>
    )},
    { title: "Assigned agent", key: "agent", render: (_: unknown, field: Owner["fields"][number]) => (
      <Space wrap>
        <Select
          showSearch
          optionFilterProp="label"
          placeholder="Choose agent"
          style={{ minWidth: 180 }}
          value={selectedAgents[field.id] || field.assignedAgent?.id}
          onChange={(value) => setSelectedAgents((prev) => ({ ...prev, [field.id]: value }))}
          options={agents.map((agent) => ({ value: agent.id, label: agent.full_name }))}
        />
        <Button size="small" type="primary" loading={assigningField === field.id}
          disabled={!agents.length}
          onClick={() => void assignAgent(field.id, field.assignedAgent?.id)}>
          Assign
        </Button>
      </Space>
    )},
  ];

  const columns = [
    { title: "Owner", dataIndex: "full_name", key: "full_name" },
    { title: "Registered", dataIndex: "createdAt", key: "createdAt", render: (value: string) => new Date(value).toLocaleDateString() },
    { title: "Fields", key: "fields", render: (_: unknown, owner: Owner) => `${owner.fields?.length || 0} submitted` },
    { title: "Online agreement", key: "onlineAgreement", render: (_: unknown, owner: Owner) => owner.onlineAgreementAcceptedAt
      ? <Tag color="green">Accepted · {owner.onlineAgreementVersion}</Tag>
      : <Tag color="orange">Not accepted</Tag> },
    { title: "Paper agreement", key: "paperAgreement", render: (_: unknown, owner: Owner) => owner.paperAgreementSignedAt
      ? <Tag color="green">Collected</Tag> : <Tag color="orange">Pending</Tag> },
    { title: "Training", key: "training", render: (_: unknown, owner: Owner) => owner.trainingCompletedAt && owner.trainedEmployeeCount === 2
      ? <Space direction="vertical" size={0}><Tag color="green">Owner + 2 employees</Tag><Typography.Text type="secondary">{owner.onboardingCompletedByAgent?.full_name || "Agent recorded"} · {new Date(owner.trainingCompletedAt!).toLocaleDateString()}</Typography.Text></Space>
      : <Tag color="orange">Pending</Tag> },
    { title: "Actions", key: "actions", render: (_: unknown, owner: Owner) => {
      const inspectionsPassed = Boolean(owner.fields?.length) &&
        owner.fields.every((field) =>
          field.onboardingStatus === "INSPECTED" &&
          field.inspections?.[0]?.status === "PASSED"
        );
      const ready = inspectionsPassed && Boolean(owner.onlineAgreementAcceptedAt) && Boolean(owner.paperAgreementSignedAt) && Boolean(owner.trainingCompletedAt) && owner.trainedEmployeeCount === 2;
      return (
        <Space wrap>
          <Button type="primary" size="small" disabled={loading || !ready}
            onClick={() => void runAction(() => approveOwner(owner.id), "Owner approved")}>
            Approve
          </Button>
          <Button danger size="small" disabled={loading}
            onClick={() => void runAction(() => rejectOwner(owner.id), "Owner rejected")}>
            Reject
          </Button>
        </Space>
      );
    }},
  ];

  return (
    <div className="mx-auto w-full max-w-7xl min-w-0">
      <Typography.Title level={2}>Owner Applications</Typography.Title>
      <Link to="/dashboard" className="text-blue-500 mb-4 inline-block">← Back to Dashboard</Link>
      {error && <Alert className="mb-4" type="error" showIcon message={error} />}
      {!agents.length && <Alert className="mb-4" type="warning" showIcon
        message="No agents available"
        description="Create an Agent account before assigning physical field inspections." />}
      <Table rowKey="id" columns={columns} dataSource={pendingOwners} loading={loading}
        expandable={{
          expandedRowRender: (owner: Owner) => (
            <div className="p-2">
              <Typography.Text strong>Field-by-field physical inspection</Typography.Text>
              <Table rowKey="id" columns={fieldColumns} dataSource={owner.fields || []}
                pagination={false} size="small" scroll={{ x: "max-content" }} locale={{ emptyText: "No fields submitted" }} />
            </div>
          ),
        }}
        locale={{ emptyText: "No pending owner applications" }} pagination={{ pageSize: 8 }} />
      <Alert className="mt-4" type="info" showIcon
        message="Final approval requires all fields to pass, the paper agreement to be collected, and training for the owner plus two employees."
        description="Online agreement acceptance is collected during registration. The paper signature and training are recorded by the assigned agent after the field visit." />
    </div>
  );
}
