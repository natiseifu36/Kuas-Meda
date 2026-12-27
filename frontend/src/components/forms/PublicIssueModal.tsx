// frontend/src/components/forms/PublicIssueModal.tsx
import React, { useEffect, useState } from "react";
import { Modal, Form, Input, Select, Upload, Button, message } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import { createIssue } from "../../api/issueApi";
import dayjs from "dayjs";
import {
  FieldSummary,
  Slot,
  getAvailableFields,
  getSlotsByField,
} from "../../api/publicApi";

const { TextArea } = Input;

interface Props {
  open: boolean;
  onClose: () => void;
}

const PublicIssueModal: React.FC<Props> = ({ open, onClose }) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [fields, setFields] = useState<FieldSummary[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingFields, setLoadingFields] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);

  useEffect(() => {
    if (!open) return;
    const loadFields = async () => {
      setLoadingFields(true);
      try {
        const data = await getAvailableFields(dayjs().format("YYYY-MM-DD"));
        setFields(data);
      } catch {
        message.error("Failed to load fields for issue reporting.");
      } finally {
        setLoadingFields(false);
      }
    };
    loadFields();
  }, [open]);

  const handleFieldChange = async (fieldId: string) => {
    form.setFieldValue("slotId", undefined);
    setSlots([]);
    setLoadingSlots(true);
    try {
      const data = await getSlotsByField(fieldId, dayjs().format("YYYY-MM-DD"));
      setSlots(data);
    } catch {
      message.error("Failed to load slots for selected field.");
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      const res = await createIssue(values);

      message.success(
        `Issue submitted! Ticket ID: ${res.ticketId || "ISS-XXXX"}`,
      );

      form.resetFields();
      onClose();
    } catch (error) {
      message.error("Failed to submit issue. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title="Report an Issue"
      open={open}
      onCancel={onClose}
      footer={null}
      width={600}
    >
      <Form layout="vertical" form={form} onFinish={handleSubmit}>
        <Form.Item
          label="Your Email"
          name="email"
          rules={[{ required: true, message: "Email is required" }]}
        >
          <Input placeholder="Enter your email" />
        </Form.Item>

        <Form.Item label="Phone Number" name="phone">
          <Input placeholder="Optional phone number" />
        </Form.Item>

        <Form.Item
          label="Issue Title"
          name="title"
          rules={[{ required: true, message: "Title is required" }]}
        >
          <Input placeholder="Short issue title" />
        </Form.Item>

        <Form.Item
          label="Description"
          name="description"
          rules={[{ required: true, message: "Description is required" }]}
        >
          <TextArea rows={4} placeholder="Describe the issue..." />
        </Form.Item>

        <Form.Item
          label="Field"
          name="fieldId"
          rules={[{ required: true, message: "Please select a field" }]}
        >
          <Select
            placeholder="Select field"
            loading={loadingFields}
            onChange={handleFieldChange}
            options={fields.map((f) => ({
              value: f.id,
              label: `${f.field_name} - ${f.field_location}`,
            }))}
          />
        </Form.Item>

        <Form.Item
          label="Slot"
          name="slotId"
          rules={[{ required: true, message: "Please select a slot" }]}
        >
          <Select
            placeholder="Select slot"
            loading={loadingSlots}
            disabled={!form.getFieldValue("fieldId")}
            options={slots.map((s) => ({
              value: s.id,
              label: `${dayjs(s.startTime).format("HH:mm")} - ${dayjs(
                s.endTime || s.startTime,
              ).format("HH:mm")} (${s.isBooked ? "BOOKED" : "AVAILABLE"})`,
            }))}
          />
        </Form.Item>

        <Form.Item label="Category" name="category">
          <Select placeholder="Select category">
            <Select.Option value="booking">Booking Issue</Select.Option>
            <Select.Option value="payment">Payment Issue</Select.Option>
            <Select.Option value="technical">Technical Issue</Select.Option>
          </Select>
        </Form.Item>

        <Form.Item name="attachments" label="Attachments">
          <Upload>
            <Button icon={<UploadOutlined />}>Upload File</Button>
          </Upload>
        </Form.Item>

        <Button
          type="primary"
          htmlType="submit"
          loading={loading}
          block
          className="bg-red-500 hover:bg-red-600"
        >
          Submit Issue
        </Button>
      </Form>
    </Modal>
  );
};

export default PublicIssueModal;
