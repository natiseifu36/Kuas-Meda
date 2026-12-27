// frontend/src/components/ui/userlist.tsx
import React from "react";
import { Form, Input } from "antd";

interface UserFieldProps {}

const UserField: React.FC<UserFieldProps> = () => {
  return (
    <>
      <h3 className="text-lg font-semibold mb-4">User Information</h3>

      <Form.Item
        label="Full Name"
        name="full_name"
        rules={[{ required: true, message: "Full name is required" }]}
      >
        <Input placeholder="Enter full name" />
      </Form.Item>

      <Form.Item
        label="Email"
        name="email"
        rules={[
          { required: true, message: "Email is required" },
          { type: "email", message: "Enter a valid email" },
        ]}
      >
        <Input placeholder="Enter email" />
      </Form.Item>

      <Form.Item
        label="Phone"
        name="phone"
        rules={[{ required: true, message: "Phone is required" }]}
      >
        <Input placeholder="Enter phone number" />
      </Form.Item>

      <Form.Item label="Additional Phone" name="additional_phone">
        <Input placeholder="Optional" />
      </Form.Item>
    </>
  );
};

export default UserField;
