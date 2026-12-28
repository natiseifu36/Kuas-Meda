import { Modal, Select, Button, message } from "antd";
import React, { useEffect, useState } from "react";
import { assignIssue } from "../../api/issueApi";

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

  useEffect(() => {
    if (visible) setSelectedAgent(currentAgentId || "");
  }, [visible, currentAgentId, issueId]);

  const handleAssign = async () => {
    if (!selectedAgent) {
      message.warning("Select an agent before submitting.");
      return;
    }
    setLoading(true);
    try {
      await assignIssue(issueId, selectedAgent);
      message.success("Issue assigned and moved to In Progress.");
      onAssigned();
      onClose();
    } catch (err: any) {
      message.error(err?.response?.data?.message || "Could not assign issue.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title="Assign / Reassign Issue" open={visible} onCancel={onClose}
      footer={null} destroyOnClose>
      <Select
        value={selectedAgent || undefined}
        onChange={setSelectedAgent}
        placeholder="Select an agent"
        className="w-full mb-4"
        showSearch
        optionFilterProp="label"
        options={agents.map((agent) => ({ value: agent.id, label: agent.full_name }))}
      />
      <Button type="primary" onClick={() => void handleAssign()} loading={loading}
        disabled={!agents.length} className="w-full">
        Submit
      </Button>
    </Modal>
  );
}
