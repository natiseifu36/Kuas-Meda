// frontend/src/components/ui/IssueModal.tsx

import React, { useState } from "react";
import { Form, Input, Button, message } from "antd";
import baseAPI from "../../api/baseAPI";

export default function IssueForm() {
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      await baseAPI.post("/issues/create", values);
      message.success("Issue reported successfully!");
      form.resetFields();
    } catch (error: any) {
      message.error(
        error?.response?.data?.message ||
          "Failed to report issue. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form form={form} onFinish={onFinish} layout="vertical">
      <Form.Item
        name="title"
        label="Issue Title"
        rules={[{ required: true, message: "Please enter the issue title" }]}
      >
        <Input disabled={loading} />
      </Form.Item>

      <Form.Item
        name="description"
        label="Description"
        rules={[{ required: true, message: "Please enter a description" }]}
      >
        <Input.TextArea rows={4} disabled={loading} />
      </Form.Item>

      <Button
        type="primary"
        htmlType="submit"
        loading={loading}
        disabled={loading}
      >
        Submit Complaint
      </Button>
    </Form>
  );
}
