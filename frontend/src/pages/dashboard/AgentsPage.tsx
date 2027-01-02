import React, { useCallback, useEffect, useState } from "react";
import { Alert, Button, Form, Input, InputNumber, Modal, Space, Switch, Table, Tag, Typography, message } from "antd";
import baseAPI from "../../api/baseAPI";

interface Agent {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: string;
  createdAt?: string;
  agentLatitude?: number | null;
  agentLongitude?: number | null;
  agentAvailableForInspections: boolean;
}

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);
  const [locationSaving, setLocationSaving] = useState(false);
  const [resettingAgentId, setResettingAgentId] = useState<string | null>(null);
  const [manualTemporaryPassword, setManualTemporaryPassword] = useState<string | null>(null);
  const [form] = Form.useForm();
  const [locationForm] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await baseAPI.get<Agent[]>("/admin/agents");
      setAgents(response.data);
    } catch (error: any) {
      message.error(error.response?.data?.message || "Failed to load agents.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const setAvailability = async (agent: Agent, available: boolean) => {
    try {
      await baseAPI.patch(`/admin/agents/${agent.id}/availability`, { available });
      setAgents((current) => current.map((item) => item.id === agent.id ? { ...item, agentAvailableForInspections: available } : item));
      message.success(available ? "Agent available for new inspections." : "Agent marked unavailable.");
    } catch (error: any) {
      message.error(error.response?.data?.message || "Could not update agent availability.");
    }
  };

  const editLocation = (agent: Agent) => {
    setEditingAgent(agent);
    locationForm.setFieldsValue({ agentLatitude: agent.agentLatitude ?? undefined, agentLongitude: agent.agentLongitude ?? undefined });
  };

  const saveLocation = async (values: any) => {
    if (!editingAgent) return;
    setLocationSaving(true);
    try {
      await baseAPI.patch(`/admin/agents/${editingAgent.id}/location`, values);
      message.success("Agent base location updated.");
      setEditingAgent(null);
      await load();
    } catch (error: any) {
      message.error(error.response?.data?.message || "Could not update agent location.");
    } finally { setLocationSaving(false); }
  };

  const resetPassword = (agent: Agent) => {
    Modal.confirm({
      title: `Reset password for ${agent.full_name}?`,
      content: `A new temporary password will be generated and sent to ${agent.email}. The agent's current password will stop working.`,
      okText: "Reset password",
      okButtonProps: { danger: true },
      onOk: async () => {
        setResettingAgentId(agent.id);
        try {
          const response = await baseAPI.post(`/admin/agents/${agent.id}/reset-password`);
          if (response.status === 202 && response.data.temporaryPassword) {
            setManualTemporaryPassword(response.data.temporaryPassword);
            Modal.info({
              title: "Email delivery failed",
              content: response.data.message || "Share the temporary password privately with the agent.",
            });
          } else {
            message.success(response.data.message || "Temporary password emailed to the agent.");
          }
        } catch (error: any) {
          message.error(error.response?.data?.message || "Could not reset agent password.");
        } finally {
          setResettingAgentId(null);
        }
      },
    });
  };

  const create = async (values: any) => {
    setSaving(true);
    try {
      const response = await baseAPI.post("/admin/agents", values);
      if (response.status === 202) {
        message.warning(response.data.message || "Agent created, but credential email failed.");
      } else {
        message.success(response.data.message || "Agent created and login details emailed.");
      }
      setOpen(false);
      form.resetFields();
      await load();
    } catch (error: any) {
      message.error(error.response?.data?.message || "Could not create agent.");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { title: "Agent", dataIndex: "full_name", key: "full_name" },
    { title: "Email", dataIndex: "email", key: "email" },
    { title: "Phone", dataIndex: "phone", key: "phone" },
    { title: "Base coordinates", key: "coordinates", render: (_: unknown, agent: Agent) => <Space direction="vertical" size={4}><span>{agent.agentLatitude != null && agent.agentLongitude != null ? `${agent.agentLatitude}, ${agent.agentLongitude}` : "Not set — manual assignment only"}</span><Button size="small" onClick={() => editLocation(agent)}>Set / edit location</Button></Space> },
    { title: "Available for inspections", key: "availability", render: (_: unknown, agent: Agent) => <Switch checked={agent.agentAvailableForInspections} onChange={(checked) => void setAvailability(agent, checked)} /> },
    { title: "Role", dataIndex: "role", key: "role", render: () => <Tag color="blue">Agent</Tag> },
    { title: "Account", key: "account", render: (_: unknown, agent: Agent) => <Button size="small" danger loading={resettingAgentId === agent.id} onClick={() => resetPassword(agent)}>Reset password</Button> },
    { title: "Joined", dataIndex: "createdAt", key: "createdAt", render: (value?: string) => value ? new Date(value).toLocaleDateString() : "—" },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography.Title level={2}>Agent Management</Typography.Title>
          <Typography.Text type="secondary">Create agent accounts and assign them to physical field inspections.</Typography.Text>
        </div>
        <Button type="primary" onClick={() => setOpen(true)}>Add Agent</Button>
      </div>
      <Alert type="info" showIcon message="New agents receive a temporary password by email and must change it at first login." />
      <Table rowKey="id" columns={columns} dataSource={agents} loading={loading}
        locale={{ emptyText: "No agents registered yet" }} scroll={{ x: "max-content" }} pagination={{ pageSize: 10 }} />
      <Modal title="Create Agent Account" open={open} onCancel={() => setOpen(false)}
        onOk={() => form.submit()} confirmLoading={saving} okText="Create agent" destroyOnClose>
        <Form form={form} layout="vertical" onFinish={create}>
          <Form.Item name="full_name" label="Full name" rules={[{required:true,whitespace:true,message:"Enter the agent's name"}]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email" rules={[{required:true,type:"email"}]}>
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="Phone number" rules={[{required:true,pattern:/^\+?[0-9]{9,15}$/,message:"Enter a valid phone number"}]}>
            <Input placeholder="e.g. 09xxxxxxxx" />
          </Form.Item>
          <Typography.Text type="secondary">Set the agent's base coordinates so new field registrations can be assigned to the nearest agent automatically. Leave both blank for manual assignment.</Typography.Text>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Form.Item name="agentLatitude" label="Agent base latitude"><InputNumber min={-90} max={90} className="w-full" /></Form.Item>
            <Form.Item name="agentLongitude" label="Agent base longitude"><InputNumber min={-180} max={180} className="w-full" /></Form.Item>
          </div>
          <Form.Item name="additional_phone" label="Additional phone (optional)">
            <Input />
          </Form.Item>
        </Form>
      </Modal>
      <Modal title="Temporary agent password" open={Boolean(manualTemporaryPassword)} onCancel={() => setManualTemporaryPassword(null)} footer={null}>
        <Alert type="warning" showIcon message="Email delivery failed. Share this password privately with the agent." />
        <Typography.Paragraph copyable className="mt-4 break-all">{manualTemporaryPassword}</Typography.Paragraph>
        <Typography.Text type="secondary">The agent should change this password immediately after signing in.</Typography.Text>
      </Modal>
            <Modal title={editingAgent ? `Set base location: ${editingAgent.full_name}` : "Set agent base location"}
        open={Boolean(editingAgent)} onCancel={() => setEditingAgent(null)} onOk={() => locationForm.submit()}
        confirmLoading={locationSaving} okText="Save coordinates" destroyOnClose>
        <Form form={locationForm} layout="vertical" onFinish={saveLocation}>
          <Typography.Text type="secondary">Use the agent's usual service base. Both coordinates are required for automatic nearest-agent assignment. Clear both to use manual assignment only.</Typography.Text>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Form.Item name="agentLatitude" label="Latitude"><InputNumber min={-90} max={90} className="w-full" /></Form.Item>
            <Form.Item name="agentLongitude" label="Longitude"><InputNumber min={-180} max={180} className="w-full" /></Form.Item>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
