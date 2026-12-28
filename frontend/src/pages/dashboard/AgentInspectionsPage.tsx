import React, { useCallback, useEffect, useState } from "react";
import {
  Alert, Button, Card, Descriptions, Empty, Form, Input, InputNumber,
  message, Modal, Select, Space, Tag, Typography,
} from "antd";
import baseAPI from "../../api/baseAPI";

interface InspectionField {
  id: string;
  field_name: string;
  field_location: string;
  size: number;
  capacity: number | null;
  hasFloodlights: boolean;
  hasShower: boolean;
  hasLockerRoom: boolean;
  opening_time: string;
  closing_time: string;
  onboardingStatus: string;
  owner: { full_name: string; email: string; phone: string };
  inspections: Array<{ status: string; inspectedAt: string; discrepancyNotes?: string | null }>;
}

const hourOf = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 0 : date.getUTCHours();
};

export default function AgentInspectionsPage() {
  const [fields, setFields] = useState<InspectionField[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState<InspectionField | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await baseAPI.get<InspectionField[]>("/agent/field-inspections");
      setFields(response.data);
    } catch (error: any) {
      message.error(error.response?.data?.message || "Could not load assigned inspections.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const openInspection = (field: InspectionField) => {
    setActive(field);
    form.resetFields();
    form.setFieldsValue({ status: undefined, discrepancyNotes: "", evidenceUrl: "" });
  };

  const submit = async (values: any) => {
    if (!active) return;
    setSaving(true);
    try {
      const { evidenceUrl, ...inspectionValues } = values;
      await baseAPI.post(`/agent/field-inspections/${active.id}`, {
        ...inspectionValues,
        evidence: evidenceUrl?.trim() ? [evidenceUrl.trim()] : undefined,
      });
      message.success("Inspection report submitted.");
      setActive(null);
      await load();
    } catch (error: any) {
      const mismatches = error.response?.data?.mismatches;
      message.error(
        mismatches?.length
          ? `Details do not match: ${mismatches.join(", ")}. Record the differences and submit as changes required.`
          : error.response?.data?.message || "Could not submit inspection.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div>
        <Typography.Title level={2}>Assigned Field Inspections</Typography.Title>
        <Typography.Text type="secondary">
          Visit each assigned field and verify its real facilities against the owner's registration.
        </Typography.Text>
      </div>
      {fields.length === 0 && !loading ? (
        <Card><Empty description="No field inspections assigned to you yet." /></Card>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {fields.map((field) => (
            <Card key={field.id} loading={loading} title={field.field_name}
              extra={<Tag color={field.onboardingStatus === "CHANGES_REQUIRED" ? "orange" : "blue"}>{field.onboardingStatus.replaceAll("_", " ")}</Tag>}>
              <Descriptions size="small" column={1}>
                <Descriptions.Item label="Owner">{field.owner.full_name}</Descriptions.Item>
                <Descriptions.Item label="Location">{field.field_location}</Descriptions.Item>
                <Descriptions.Item label="Registered capacity">{field.capacity ?? "Not supplied"}</Descriptions.Item>
                <Descriptions.Item label="Registered field size">{field.size}</Descriptions.Item>
                <Descriptions.Item label="Floodlights">{field.hasFloodlights ? "Yes" : "No"}</Descriptions.Item>
                <Descriptions.Item label="Shower">{field.hasShower ? "Yes" : "No"}</Descriptions.Item>
                <Descriptions.Item label="Locker room">{field.hasLockerRoom ? "Yes" : "No"}</Descriptions.Item>
                <Descriptions.Item label="Working hours">{String(hourOf(field.opening_time)).padStart(2, "0")}:00 – {String(hourOf(field.closing_time)).padStart(2, "0")}:00</Descriptions.Item>
              </Descriptions>
              {field.inspections[0]?.discrepancyNotes && (
                <Alert className="mb-3" type="warning" showIcon message="Previous inspection notes" description={field.inspections[0].discrepancyNotes} />
              )}
              <Button type="primary" block onClick={() => openInspection(field)}>Record physical inspection</Button>
            </Card>
          ))}
        </div>
      )}

      <Modal title={active ? `Inspect: ${active.field_name}` : "Field inspection"}
        open={Boolean(active)} onCancel={() => setActive(null)} onOk={() => form.submit()}
        confirmLoading={saving} okText="Submit inspection" width={620} destroyOnClose>
        {active && (
          <>
            <Alert className="mb-4" type="info" showIcon
              message="Enter what you physically verified at the field, not what the owner originally submitted." />
            <Form form={form} layout="vertical" onFinish={submit}>
              <Form.Item name="verifiedHasFloodlights" label="Are working floodlights installed?" rules={[{ required: true, message: "Verify and select yes or no." }]}>
                <Select placeholder="Select the physically verified result" options={[
                  { value: true, label: "Yes — working floodlights are installed" },
                  { value: false, label: "No — working floodlights are not installed" },
                ]} />
              </Form.Item>
              <Form.Item name="verifiedHasShower" label="Is a shower facility available and usable?" rules={[{ required: true, message: "Verify and select yes or no." }]}>
                <Select placeholder="Select verified result" options={[{ value: true, label: "Yes" }, { value: false, label: "No" }]} />
              </Form.Item>
              <Form.Item name="verifiedHasLockerRoom" label="Is a locker room available and usable?" rules={[{ required: true, message: "Verify and select yes or no." }]}>
                <Select placeholder="Select verified result" options={[{ value: true, label: "Yes" }, { value: false, label: "No" }]} />
              </Form.Item>
              <div className="grid grid-cols-2 gap-3">
                <Form.Item name="verifiedCapacity" label="Verified capacity (persons)" rules={[{required:true,type:"number",min:1,message:"Enter the capacity you physically verified."}]}>
                  <InputNumber min={1} className="w-full" />
                </Form.Item>
                <Form.Item name="verifiedSize" label="Verified field size (players)" rules={[{required:true,type:"number",min:1,message:"Enter the field size you physically verified."}]}>
                  <InputNumber min={1} max={22} className="w-full" />
                </Form.Item>
                <Form.Item name="verifiedOpeningHour" label="Opening hour" rules={[{required:true,type:"number",min:0,max:23,message:"Enter the verified opening hour."}]}>
                  <InputNumber min={0} max={23} className="w-full" />
                </Form.Item>
                <Form.Item name="verifiedClosingHour" label="Closing hour" rules={[{required:true,type:"number",min:1,max:23,message:"Enter the verified closing hour."}]}>
                  <InputNumber min={1} max={23} className="w-full" />
                </Form.Item>
              </div>
              <Form.Item name="status" label="Inspection result" rules={[{required:true}]}>
                <Select options={[
                  {value:"PASSED",label:"Passed — all details match"},
                  {value:"CHANGES_REQUIRED",label:"Changes required — details differ"},
                  {value:"FAILED",label:"Failed — field does not meet requirements"},
                ]} />
              </Form.Item>
              <Form.Item name="discrepancyNotes" label="Notes / differences found" dependencies={["status"]}
                rules={[{ validator: async (_, value) => {
                  const status = form.getFieldValue("status");
                  if (status !== "PASSED" && !String(value || "").trim()) {
                    throw new Error("Explain why this field did not pass inspection.");
                  }
                }}]}>
                <Input.TextArea rows={3} placeholder="Explain any differences or issues found during the visit." />
              </Form.Item>
              <Form.Item name="evidenceUrl" label="Supporting evidence link (optional)" rules={[{type:"url",message:"Enter a valid https:// or http:// link."}]}>
                <Input placeholder="https://..." />
              </Form.Item>
            </Form>
          </>
        )}
      </Modal>
    </div>
  );
}
