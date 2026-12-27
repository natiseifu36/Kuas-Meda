// frontend/src/components/ui/AssignModal.tsx
import { Modal, Select, Button } from "antd";
import React, { useState } from "react";
import baseApi from "../../api/baseAPI";

interface AssignModalProps {
  visible: boolean;
  onClose: () => void;
  issueId: string;
  agents: { id: string; full_name: string }[];
  currentAgentId?: string;
  onAssigned: () => void;
}

export function AssignModal({
  visible,
  onClose,
  issueId,
  agents,
  currentAgentId,
  onAssigned,
}: AssignModalProps) {
  const [selectedAgent, setSelectedAgent] = useState(currentAgentId || "");
  const [loading, setLoading] = useState(false);

  const handleAssign = async () => {
    setLoading(true);
    try {
      await baseApi.post(`/issues/assign/${issueId}`, {
        agentId: selectedAgent,
      });
      onAssigned();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title="Assign / Reassign Issue"
      open={visible}
      onCancel={onClose}
      footer={null}
    >
      <Select
        value={selectedAgent}
        onChange={setSelectedAgent}
        placeholder="Select an agent"
        className="w-full mb-4"
      >
        {agents.map((agent) => (
          <Select.Option key={agent.id} value={agent.id}>
            {agent.full_name}
          </Select.Option>
        ))}
      </Select>
      <Button
        type="primary"
        onClick={handleAssign}
        loading={loading}
        className="w-full"
      >
        Submit
      </Button>
    </Modal>
  );
}
