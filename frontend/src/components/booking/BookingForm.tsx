// frontend/src/components/booking/BookigForm.tsx
import React, { useEffect } from "react";
import { Form, Input, Button } from "antd";
import { useBooking } from "../../hooks/useBooking";

export default function BookingForm() {
  const { submitUserInfo, userInfo } = useBooking();
  const [form] = Form.useForm();

  useEffect(() => {
    if (userInfo) {
      form.setFieldsValue(userInfo);
    }
  }, [userInfo, form]);

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={(values) => submitUserInfo(values)}
      className="space-y-4"
    >
      <Form.Item
        label="Full Name"
        name="fullName"
        rules={[{ required: true, message: "Please enter your full name" }]}
      >
        <Input className="rounded-md" />
      </Form.Item>

      <Form.Item
        label="Email"
        name="email"
        rules={[
          { required: true, message: "Please enter your email" },
          { type: "email", message: "Please enter a valid email" },
        ]}
      >
        <Input className="rounded-md" />
      </Form.Item>

      <Form.Item
        label="Phone"
        name="phone"
        rules={[{ required: true, message: "Please enter your phone" }]}
      >
        <Input className="rounded-md" />
      </Form.Item>

      <Form.Item label="Additional Phone" name="additionalPhone">
        <Input className="rounded-md" />
      </Form.Item>

      <Button type="primary" htmlType="submit" block className="mt-2">
        Continue
      </Button>
    </Form>
  );
}
