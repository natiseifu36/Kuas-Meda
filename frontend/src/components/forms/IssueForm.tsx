// frontend/src/components/forms/IssueForm.tsx
import React from "react";
import { Form, Input, Button } from "antd";
import baseAPI from "../../api/baseAPI";

export default function IssueForm() {
  const onFinish = async (values: any) => {
    await baseAPI.post("/issues/create", values);
  };

  return (
    <Form onFinish={onFinish} layout="vertical">
      <Form.Item name="title" label="Issue Title" required>
        <Input />
      </Form.Item>

      <Form.Item name="description" label="Description" required>
        <Input.TextArea rows={4} />
      </Form.Item>

      <Button type="primary" htmlType="submit">
        Submit Complaint
      </Button>
    </Form>
  );
}