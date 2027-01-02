// frontend/src/pages/dashboard/FieldsPage.tsx
import React, { useCallback, useEffect, useState } from "react";
import {
  Table, Button, Modal, Form, Input, InputNumber, message, Space,
  Popconfirm, Select, Alert, Checkbox,
} from "antd";
import {
  getFields, createField, updateField, deleteField,
} from "../../services/field.service";
import { getApprovedOwners, ApprovedOwner } from "../../services/owner.service";
import { Link, useParams } from "react-router-dom";
import { useLoginStore } from "../../store/loginStore";
import baseAPI from "../../api/baseAPI";

interface Field {
  id: string;
  fieldSlug?: string;
  ownerId?: string;
  owner?: { id?: string; full_name?: string; approval?: string };
  field_name: string;
  field_location: string;
  field_latitude?: number;
  field_longitude?: number;
  opening_time?: string;
  closing_time?: string;
  break_start?: string | null;
  break_end?: string | null;
  size?: number;
  capacity?: number | null;
  hasFloodlights?: boolean;
  hasShower?: boolean;
  hasLockerRoom?: boolean;
  price: number;
  slotDurationMinutes?: number;
  minBookingSlots?: number;
  maxBookingSlots?: number;
  onboardingStatus?: string;
  assignedAgent?: { id: string; full_name: string } | null;
}

const PUBLIC_APP_URL = (import.meta.env.VITE_PUBLIC_APP_URL || "https://kuas-meda.netlify.app").replace(/\/$/, "");
const getFieldBookingUrl = (field: Field) => `${PUBLIC_APP_URL}/${field.fieldSlug || field.field_name.toLowerCase().replace(/[^a-z0-9]/g, "")}`;

const hourOptions = Array.from({ length: 24 }, (_, hour) => ({
  value: hour,
  label: `${String(hour).padStart(2, "0")}:00`,
}));

function getHour(value?: string | null): number | undefined {
  if (!value) return undefined;
  const match = String(value).match(/T(\d{2}):/);
  return match ? Number(match[1]) : undefined;
}

const FieldsPage: React.FC = () => {
  const { fieldSlug } = useParams<{ fieldSlug?: string }>();
  const user = useLoginStore((state) => state.user);
  const [fields, setFields] = useState<Field[]>([]);
  const [approvedOwners, setApprovedOwners] = useState<ApprovedOwner[]>([]);
  const [agents, setAgents] = useState<Array<{id:string;full_name:string}>>([]);
  const [selectedAgents, setSelectedAgents] = useState<Record<string,string>>({});
  const [assigningField, setAssigningField] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingField, setEditingField] = useState<Field | null>(null);
  const [qrPreviewField, setQrPreviewField] = useState<Field | null>(null);
  const [form] = Form.useForm();
  const isAdmin = user?.role === "Admin";

  const fetchAllFields = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getFields(isAdmin ? undefined : fieldSlug);
      setFields(data);
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed to fetch fields");
    } finally {
      setLoading(false);
    }
  }, [isAdmin, fieldSlug]);

  useEffect(() => {
    if (!user) return;
    void fetchAllFields();
    if (isAdmin) {
      getApprovedOwners()
        .then(setApprovedOwners)
        .catch((err: any) => message.error(err.response?.data?.message || "Failed to load approved owners"));
      baseAPI.get<Array<{id:string;full_name:string}>>("/admin/agents")
        .then((response) => setAgents(response.data))
        .catch((err: any) => message.error(err.response?.data?.message || "Failed to load agents"));
    }
  }, [user, isAdmin, fieldSlug, fetchAllFields]);

  const handleSubmit = async (values: any) => {
    try {
      if (editingField) {
        const { ownerId: _ignoredOwnerId, ...updateValues } = values;
        await updateField(editingField.id, updateValues);
        message.success("Field updated successfully");
      } else {
        await createField(values);
        message.success("Field created successfully");
      }
      setModalOpen(false);
      setEditingField(null);
      form.resetFields();
      await fetchAllFields();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Operation failed");
    }
  };

  const assignInspectionAgent = async (field: Field) => {
    const agentId = selectedAgents[field.id] || field.assignedAgent?.id;
    if (!agentId) {
      message.warning("Select an agent first.");
      return;
    }
    setAssigningField(field.id);
    try {
      await baseAPI.patch(`/admin/fields/${field.id}/inspection/assign`, { agentId });
      message.success("Agent assigned for physical inspection.");
      await fetchAllFields();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Could not assign inspection agent.");
    } finally {
      setAssigningField(null);
    }
  };

  const approveInspectedField = async (field: Field) => {
    try {
      await baseAPI.post(`/admin/fields/${field.id}/approve`);
      message.success("Field approved for public booking.");
      await fetchAllFields();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Could not approve field.");
    }
  };

  const downloadFieldQr = async (field: Field) => {
    const qrUrl = "https://quickchart.io/qr?size=1200&margin=4&format=png&text=" + encodeURIComponent(getFieldBookingUrl(field));
    try {
      const response = await fetch(qrUrl);
      if (!response.ok) throw new Error("QR image request failed");
      const blob = await response.blob();
      if (!blob.type.includes("image")) throw new Error("QR service did not return an image");
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = "kuas-meda-" + field.id + "-booking-qr.png";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch {
      message.error("Could not download the QR code. Please try again.");
    }
  };

  const handleDeleteField = async (id: string) => {
    try {
      await deleteField(id);
      message.success("Field deleted successfully");
      await fetchAllFields();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Delete failed");
    }
  };

  const columns = [
    { title: "Name", dataIndex: "field_name", key: "field_name" },
    { title: "Location", dataIndex: "field_location", key: "field_location" },
    { title: "Size", dataIndex: "size", key: "size" },
    { title: "Price (ETB/hour)", dataIndex: "price", key: "price" },
    { title: "Hours", key: "hours", render: (_: unknown, record: Field) => {
      const start = getHour(record.opening_time);
      const end = getHour(record.closing_time);
      return start == null || end == null ? "—" : `${String(start).padStart(2, "0")}:00–${String(end).padStart(2, "0")}:00`;
    } },
    { title: "Slot length", key: "slotDuration", render: (_: unknown, record: Field) => `${record.slotDurationMinutes ?? 60} min` },
    { title: "Booking range", key: "bookingRange", render: (_: unknown, record: Field) => `${record.minBookingSlots ?? 1}–${record.maxBookingSlots ?? 4} slots` },
    { title: "Facilities", key: "facilities", render: (_: unknown, record: Field) => (
      <div className="text-xs space-y-1">
        <div>Lights: {record.hasFloodlights ? "Yes" : "No"}</div>
        <div>Shower: {record.hasShower ? "Yes" : "No"}</div>
        <div>Locker: {record.hasLockerRoom ? "Yes" : "No"}</div>
      </div>
    ) },
    ...(isAdmin ? [{
      title: "Owner",
      key: "owner",
      render: (_: unknown, record: Field) => record.owner?.full_name || "N/A",
    }] : []),
    ...(isAdmin ? [{
      title: "Inspection",
      key: "inspection",
      render: (_: unknown, record: Field) => (
        <Space direction="vertical" size={2}>
          <span>{(record.onboardingStatus || "PENDING_INSPECTION").replaceAll("_", " ")}</span>
          <Space wrap>
            <Select
              size="small"
              showSearch
              optionFilterProp="label"
              placeholder="Assign agent"
              style={{ minWidth: 150 }}
              value={selectedAgents[record.id] || record.assignedAgent?.id}
              onChange={(value) => setSelectedAgents((prev) => ({ ...prev, [record.id]: value }))}
              options={agents.map((agent) => ({ value: agent.id, label: agent.full_name }))}
            />
            <Button size="small" loading={assigningField === record.id}
              disabled={!agents.length || ["INSPECTED", "APPROVED"].includes(record.onboardingStatus || "")}
              onClick={() => void assignInspectionAgent(record)}>
              Assign
            </Button>
          </Space>
        </Space>
      ),
    }] : []),
    {
      title: "QR Code",
      key: "qrCode",
      render: (_: unknown, record: Field) => record.onboardingStatus === "APPROVED"
        ? <Button type="link" size="small" onClick={() => setQrPreviewField(record)}>Preview QR</Button>
        : <span className="text-gray-400">Available after approval</span>,
    },
    {
      title: "Actions",
      key: "actions",
      render: (_: unknown, record: Field) => (
        <Space>
          <Button size="small" onClick={() => {
            setEditingField(record);
            form.setFieldsValue({
              ...record,
              opening_hour: getHour(record.opening_time),
              closing_hour: getHour(record.closing_time),
              break_start_hour: getHour(record.break_start),
              break_end_hour: getHour(record.break_end),
              slotDurationMinutes: record.slotDurationMinutes ?? 60,
              minBookingSlots: record.minBookingSlots ?? 1,
              maxBookingSlots: record.maxBookingSlots ?? 4,
              hasFloodlights: record.hasFloodlights ?? false,
            });
            setModalOpen(true);
          }}>Edit</Button>
          {isAdmin && record.owner?.approval === "approved" && record.onboardingStatus === "INSPECTED" && (
            <Button size="small" type="primary" onClick={() => void approveInspectedField(record)}>Approve field</Button>
          )}
          {isAdmin && <Popconfirm title="Delete this field?" onConfirm={() => handleDeleteField(record.id)}>
            <Button size="small" danger>Delete</Button>
          </Popconfirm>}
        </Space>
      ),
    },
  ];

  if (!user) return null;

  return (
    <div className="w-full min-w-0 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold">Fields Management</h2>
          <Link to="/dashboard" className="text-blue-500 text-sm">← Back to Dashboard</Link>
        </div>
        {isAdmin && (
          <Button type="primary" disabled={!approvedOwners.length} onClick={() => {
            setEditingField(null);
            form.resetFields();
            setModalOpen(true);
          }}>+ Add Field</Button>
        )}
      </div>

      {isAdmin && approvedOwners.length === 0 && (
        <Alert type="info" showIcon message="No approved owners available"
          description="Approve an owner after inspection and signed-agreement verification before registering a field for them." />
      )}

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4">
        <Table rowKey="id" columns={columns} dataSource={fields} loading={loading} scroll={{ x: "max-content" }} pagination={{ pageSize: 8 }} />
      </div>


      <Modal
        title={qrPreviewField ? "Booking QR — " + qrPreviewField.field_name : "Booking QR Preview"}
        open={Boolean(qrPreviewField)}
        onCancel={() => setQrPreviewField(null)}
        footer={qrPreviewField ? [
          <Button key="close" onClick={() => setQrPreviewField(null)}>Close</Button>,
          <Button key="download" type="primary" onClick={() => void downloadFieldQr(qrPreviewField)}>Download QR</Button>,
        ] : null}
        destroyOnClose
      >
        {qrPreviewField && (
          <div className="flex flex-col items-center gap-2 py-3 text-center">
            <div className="text-lg font-semibold">{qrPreviewField.field_name}</div>
            <div className="text-sm text-gray-500">{qrPreviewField.field_location}</div>
            <img className="h-64 w-64 rounded bg-white p-2"
              src={"https://quickchart.io/qr?size=900&margin=3&format=png&text=" + encodeURIComponent(getFieldBookingUrl(qrPreviewField))}
              alt={"Booking QR code for " + qrPreviewField.field_name} />
            <div className="text-sm font-medium">Scan to book this field</div>
          </div>
        )}
      </Modal>

      <Modal title={editingField ? "Edit Field" : "Create Field"} open={modalOpen}
        onCancel={() => setModalOpen(false)} onOk={() => form.submit()} destroyOnClose>
        <Form layout="vertical" form={form} onFinish={handleSubmit}>
          {!editingField && (
            <Form.Item label="Approved owner" name="ownerId" rules={[{ required: true, message: "Select an approved owner" }]}>
              <Select showSearch optionFilterProp="label"
                options={approvedOwners.map((owner) => ({ value: owner.id, label: owner.full_name }))}
                placeholder="Select field owner" />
            </Form.Item>
          )}
          <Form.Item label="Field Name" name="field_name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item label="Location" name="field_location" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Form.Item label="Opening hour" name="opening_hour" rules={[{ required: true }]}>
              <Select options={hourOptions} placeholder="Select opening hour" />
            </Form.Item>
            <Form.Item label="Closing hour" name="closing_hour" rules={[{ required: true }]}>
              <Select options={hourOptions} placeholder="Select closing hour" />
            </Form.Item>
            <Form.Item label="Break starts (optional)" name="break_start_hour">
              <Select allowClear options={hourOptions} placeholder="No break" />
            </Form.Item>
            <Form.Item label="Break ends (optional)" name="break_end_hour">
              <Select allowClear options={hourOptions} placeholder="No break" />
            </Form.Item>
            <Form.Item label="Field size" name="size" rules={[{ required: true, type: "number", min: 1 }]}>
              <InputNumber min={1} className="w-full" />
            </Form.Item>
            <Form.Item label="Maximum capacity (persons)" name="capacity" rules={[{ required: true, type: "number", min: 1 }]}>
              <InputNumber min={1} className="w-full" />
            </Form.Item>
            <Form.Item name="hasFloodlights" valuePropName="checked" initialValue={false}>
              <Checkbox>Field has working floodlights</Checkbox>
            </Form.Item>
            <Form.Item name="hasShower" valuePropName="checked" initialValue={false}>
              <Checkbox>Shower facility available</Checkbox>
            </Form.Item>
            <Form.Item name="hasLockerRoom" valuePropName="checked" initialValue={false}>
              <Checkbox>Locker room available</Checkbox>
            </Form.Item>
            <Form.Item label="Price per hour (ETB)" name="price" rules={[{ required: true, type: "number", min: 1 }]}>
              <InputNumber min={1} className="w-full" />
            </Form.Item>
            <Form.Item label="Slot duration" name="slotDurationMinutes" rules={[{ required: true }]} initialValue={60}>
              <Select options={[{value:15,label:"15 minutes"},{value:20,label:"20 minutes"},{value:30,label:"30 minutes"},{value:45,label:"45 minutes"},{value:60,label:"1 hour"},{value:90,label:"1.5 hours"},{value:120,label:"2 hours"},{value:180,label:"3 hours"},{value:240,label:"4 hours"}]} />
            </Form.Item>
            <Form.Item label="Minimum slots per booking" name="minBookingSlots" rules={[{required:true,type:"number",min:1}]} initialValue={1}>
              <InputNumber min={1} className="w-full" />
            </Form.Item>
            <Form.Item label="Maximum slots per booking" name="maxBookingSlots" rules={[{required:true,type:"number",min:1}]} initialValue={4}>
              <InputNumber min={1} max={24} className="w-full" />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default FieldsPage;
