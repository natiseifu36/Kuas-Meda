import React, { useCallback, useEffect, useState } from "react";
import { Alert, Button, Form, Input, List, Modal, Space, Tag, Typography, message } from "antd";
import baseAPI from "../../api/baseAPI";

interface Agreement { id: string; version: string; content: string; isActive: boolean; approvedAt: string; }

export default function OwnerAgreementPage() {
  const [agreements, setAgreements] = useState<Agreement[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await baseAPI.get<Agreement[]>("/admin/owner-agreement");
      setAgreements(response.data);
    } catch (error: any) {
      message.error(error.response?.data?.message || "Could not load agreement versions.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const publish = async (values: { version: string; content: string }) => {
    setSaving(true);
    try {
      await baseAPI.put("/admin/owner-agreement", values);
      message.success("Approved agreement published. New registrations will be required to accept this version.");
      form.resetFields();
      await load();
    } catch (error: any) {
      message.error(error.response?.data?.message || "Could not publish agreement.");
    } finally { setSaving(false); }
  };

  return (
    <div className="mx-auto w-full max-w-5xl min-w-0 space-y-5">
      <Typography.Title level={2}>Owner Terms and Agreement</Typography.Title>
      <Alert type="warning" showIcon message="Only publish wording that has been reviewed and approved by Kuas-Meda administration. This page does not create legal terms for you." />
      <Form form={form} layout="vertical" onFinish={publish} className="rounded-xl border p-4 sm:p-5">
        <Typography.Title level={4}>Publish approved agreement</Typography.Title>
        <Form.Item name="version" label="Agreement version" rules={[{required:true,whitespace:true},{max:40}]}>
          <Input placeholder="e.g. 1.0-2027" />
        </Form.Item>
        <Form.Item name="content" label="Full approved agreement text" rules={[{required:true,whitespace:true,min:100,message:"Paste the complete approved agreement (at least 100 characters)."}]}>
          <Input.TextArea rows={12} placeholder="Paste the exact agreement text approved by Kuas-Meda administration." />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={saving}>Publish as active agreement</Button>
      </Form>
      <Typography.Title level={4}>Published versions</Typography.Title>
      <List loading={loading} bordered dataSource={agreements} locale={{emptyText:"No agreement has been published yet."}}
        renderItem={(agreement) => <List.Item>
          <div className="w-full">
            <Space><Typography.Text strong>Version {agreement.version}</Typography.Text>{agreement.isActive && <Tag color="green">Active</Tag>}</Space>
            <Typography.Paragraph ellipsis={{rows:3, expandable:true, symbol:"Show more"}} className="mt-2 whitespace-pre-wrap">{agreement.content}</Typography.Paragraph>
            <Typography.Text type="secondary">Published {new Date(agreement.approvedAt).toLocaleString()}</Typography.Text>
          </div>
        </List.Item>} />
    </div>
  );
}
