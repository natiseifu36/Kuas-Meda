// frontend/src/pages/AddFieldsPage.tsx
import React from "react";
import { Form, Button, message } from "antd";
import FieldList from "../../components/ui/FieldList";
import { createField } from "../../services/field.service";

const AddFieldsPage: React.FC = () => {
  const [form] = Form.useForm();

  const handleSubmit = async (values: any) => {
    try {
      const fields = values.fields;

      for (const field of fields) {
        const formatted = {
          name: field.field_name,
          location: field.field_location,
          latitude: field.field_latitude,
          longitude: field.field_longitude,
          opening_time: field.opening_time,
          closing_time: field.closing_time,
          break_start: field.break_start ?? null,
          break_end: field.break_end ?? null,
          size: field.size,
          price: field.price,
        };

        await createField(formatted);
      }

      message.success("Fields created successfully");
      form.resetFields();
    } catch (error: any) {
      message.error(error.response?.data?.message || "Failed to create fields");
    }
  };

  return (
    <div style={{ maxWidth: 900, margin: "40px auto" }}>
      <h2>Add Fields</h2>

      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <FieldList />

        <Button type="primary" htmlType="submit" block>
          Submit All Fields
        </Button>
      </Form>
    </div>
  );
};

export default AddFieldsPage;
