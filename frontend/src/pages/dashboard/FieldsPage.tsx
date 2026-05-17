// frontend/src/pages/dashboard/FieldsPage.tsx
import React, { useEffect, useState } from "react";
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  message,
  Space,
  Popconfirm,
} from "antd";
import {
  getFields,
  createField,
  updateField,
  deleteField,
} from "../../services/field.service";
import { Link } from "react-router-dom";
import { useLoginStore } from "../../store/loginStore";

interface Field {
  id: string;
  ownerId?: string;
  owner?: { name?: string };
  field_name: string;
  field_location: string;
  field_latitude?: number;
  field_longitude?: number;
  size?: number;
  price: number;
}

const FieldsPage: React.FC = () => {
  const user = useLoginStore((state) => state.user);

  const [fields, setFields] = useState<Field[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingField, setEditingField] = useState<Field | null>(null);
  const [form] = Form.useForm();

  const isAdmin = user?.role === "Admin";

  const fetchAllFields = async () => {
    try {
      setLoading(true);
      const data = await getFields();
      setFields(data);
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed to fetch fields");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchAllFields();
  }, [user]);

  const handleSubmit = async (values: any) => {
    try {
      if (editingField) {
        await updateField(editingField.id, values);
        message.success("Field updated successfully");
      } else {
        await createField(values);
        message.success("Field created successfully");
      }

      setModalOpen(false);
      setEditingField(null);
      form.resetFields();
      fetchAllFields();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Operation failed");
    }
  };

  const handleDeleteField = async (id: string) => {
    try {
      await deleteField(id);
      message.success("Field deleted successfully");
      fetchAllFields();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Delete failed");
    }
  };

  const columns = [
    { title: "Name", dataIndex: "field_name" },
    { title: "Location", dataIndex: "field_location" },
    { title: "Size", dataIndex: "size" },
    { title: "Price", dataIndex: "price" },
    ...(isAdmin
      ? [
          {
            title: "Owner",
            render: (_: any, record: Field) => record.owner?.name || "N/A",
          },
        ]
      : []),
    {
      title: "Actions",
      render: (_: any, record: Field) =>
        isAdmin ? (
          <Space>
            <Button
              size="small"
              onClick={() => {
                setEditingField(record);
                form.setFieldsValue(record);
                setModalOpen(true);
              }}
            >
              Edit
            </Button>

            <Popconfirm
              title="Delete this field?"
              onConfirm={() => handleDeleteField(record.id)}
            >
              <Button size="small" danger>
                Delete
              </Button>
            </Popconfirm>
          </Space>
        ) : null,
    },
  ];

  if (!user) return null;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold">Fields Management</h2>
          <Link to="/dashboard" className="text-blue-500 text-sm">
            ← Back to Dashboard
          </Link>
        </div>

        {isAdmin && (
          <Button
            type="primary"
            onClick={() => {
              setEditingField(null);
              form.resetFields();
              setModalOpen(true);
            }}
          >
            + Add Field
          </Button>
        )}
      </div>

      {/* Table Container */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4">
        <Table
          rowKey="id"
          columns={columns}
          dataSource={fields}
          loading={loading}
          pagination={{ pageSize: 8 }}
        />
      </div>

      {/* Modal */}
      <Modal
        title={editingField ? "Edit Field" : "Create Field"}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
      >
        <Form layout="vertical" form={form} onFinish={handleSubmit}>
          <Form.Item
            label="Field Name"
            name="field_name"
            rules={[{ required: true }]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            label="Location"
            name="field_location"
            rules={[{ required: true }]}
          >
            <Input />
          </Form.Item>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Form.Item label="Size" name="size">
              <InputNumber className="w-full" />
            </Form.Item>

            <Form.Item label="Price" name="price" rules={[{ required: true }]}>
              <InputNumber className="w-full" />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default FieldsPage;
