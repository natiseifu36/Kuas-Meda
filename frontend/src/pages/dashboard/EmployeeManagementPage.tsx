import React, { useCallback, useEffect, useState } from "react";
import { Alert, Button, Form, Input, Modal, Select, Space, Switch, Table, Tag, Typography, message } from "antd";
import { useLoginStore } from "../../store/loginStore";
import baseAPI from "../../api/baseAPI";

interface EmployeeField {
  id: string;
  field_name: string;
  field_location: string;
}

interface Employee {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  employeeRole: "FIELD_MANAGER" | "FIELD_ATTENDANT";
  isActive: boolean;
  createdAt: string;
  fields: Array<{ id: string; field_name: string }>;
}

const roleLabel: Record<Employee["employeeRole"], string> = {
  FIELD_MANAGER: "Field Manager",
  FIELD_ATTENDANT: "Field Attendant",
};

export default function EmployeeManagementPage() {
  const user = useLoginStore((state) => state.user);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [fields, setFields] = useState<EmployeeField[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);
  const [form] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [employeeResponse, fieldResponse] = await Promise.all([
        baseAPI.get<Employee[]>("/owner/employees"),
        baseAPI.get<EmployeeField[]>("/owner/employee-fields"),
      ]);
      setEmployees(employeeResponse.data);
      setFields(fieldResponse.data);
    } catch (error: any) {
      message.error(error.response?.data?.message || "Could not load employee accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const createEmployee = async (values: {
    full_name: string;
    email: string;
    phone: string;
    employeeRole: Employee["employeeRole"];
    fieldIds: string[];
  }) => {
    setSaving(true);
    try {
      const response = await baseAPI.post("/owner/employees", values);
      if (response.data.temporaryPassword) {
        setTemporaryPassword(response.data.temporaryPassword);
      } else {
        message.success(response.data.message || "Employee account created.");
      }
      setModalOpen(false);
      form.resetFields();
      await load();
    } catch (error: any) {
      message.error(error.response?.data?.message || "Could not create employee account.");
    } finally {
      setSaving(false);
    }
  };

  const setEmployeeActive = async (employee: Employee, active: boolean) => {
    try {
      await baseAPI.patch("/owner/employees/" + employee.id + "/active", { active });
      message.success(active ? "Employee reactivated." : "Employee deactivated.");
      await load();
    } catch (error: any) {
      message.error(error.response?.data?.message || "Could not update employee status.");
    }
  };

  const columns = [
    { title: "Employee", dataIndex: "full_name", key: "full_name" },
    { title: "Email", dataIndex: "email", key: "email" },
    { title: "Phone", dataIndex: "phone", key: "phone" },
    {
      title: "Role",
      dataIndex: "employeeRole",
      key: "employeeRole",
      render: (role: Employee["employeeRole"]) => <Tag color="blue">{roleLabel[role]}</Tag>,
    },
    {
      title: "Assigned fields",
      dataIndex: "fields",
      key: "fields",
      render: (assignedFields: Employee["fields"]) => assignedFields.map((field) => field.field_name).join(", ") || "—",
    },
    {
      title: "Account",
      dataIndex: "isActive",
      key: "isActive",
      render: (active: boolean, employee: Employee) => (
        <Space>
          <Switch checked={active} onChange={(checked) => void setEmployeeActive(employee, checked)} />
          <Tag color={active ? "green" : "default"}>{active ? "Active" : "Inactive"}</Tag>
        </Space>
      ),
    },
    { title: "Created", dataIndex: "createdAt", key: "createdAt", render: (value: string) => new Date(value).toLocaleDateString() },
  ];

  const activeCount = employees.filter((employee) => employee.isActive).length;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography.Title level={2}>Employee Management</Typography.Title>
          <Typography.Text type="secondary">Create employee logins, assign your fields, and control account access.</Typography.Text>
        </div>
        <Button type="primary" disabled={activeCount >= 2 || fields.length === 0} onClick={() => setModalOpen(true)}>
          Add Employee
        </Button>
      </div>

      <Alert
        type="info"
        showIcon
        message={activeCount + " of 2 active employee accounts"}
        description="Employees receive a temporary password by email and must change it at first login. They can scan customer booking QR codes only for fields assigned to them."
      />

      {fields.length === 0 && (
        <Alert type="warning" showIcon message="No approved fields are available to assign." description="An employee can only be assigned to fields that have completed approval." />
      )}

      <Table
        rowKey="id"
        columns={columns}
        dataSource={employees}
        loading={loading}
        scroll={{ x: "max-content" }}
        pagination={{ pageSize: 10 }}
        locale={{ emptyText: "No employees created yet." }}
      />

      <Modal
        title="Create Employee Account"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={saving}
        okText="Create employee"
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={createEmployee}>
          <Form.Item name="full_name" label="Full name" rules={[{ required: true, whitespace: true }]}>
            <Input autoComplete="name" />
          </Form.Item>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: "email" }]}>
            <Input autoComplete="email" />
          </Form.Item>
          <Form.Item
            name="phone"
            label="Ethiopian mobile number"
            rules={[{ required: true, pattern: /^(\+251|0)9\d{8}$/, message: "Enter a valid Ethiopian mobile number." }]}
          >
            <Input placeholder="09xxxxxxxx or +2519xxxxxxxx" />
          </Form.Item>
          <Form.Item name="employeeRole" label="Employee role" rules={[{ required: true }]}>
            <Select options={[
              { value: "FIELD_MANAGER", label: "Field Manager" },
              { value: "FIELD_ATTENDANT", label: "Field Attendant" },
            ]} />
          </Form.Item>
          <Form.Item name="fieldIds" label="Assign fields" rules={[{ required: true, type: "array", min: 1, message: "Select at least one field." }]}>
            <Select
              mode="multiple"
              allowClear
              optionFilterProp="label"
              placeholder="Choose one or more of your approved fields"
              options={fields.map((field) => ({ value: field.id, label: field.field_name + " — " + field.field_location }))}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Temporary employee password"
        open={Boolean(temporaryPassword)}
        onCancel={() => setTemporaryPassword(null)}
        footer={<Button type="primary" onClick={() => setTemporaryPassword(null)}>Done</Button>}
      >
        <Alert type="warning" showIcon message="The email could not be delivered. Share this temporary password privately with the employee." />
        <Typography.Paragraph className="mt-4 break-all" copyable>{temporaryPassword}</Typography.Paragraph>
      </Modal>
    </div>
  );
}
