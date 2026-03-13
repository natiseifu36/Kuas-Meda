// frontend/src/pages/dashboard/PaymentsPage.tsx
import React, { useEffect, useState } from "react";
import { Table, Select, Card, Row, Col } from "antd";
import axios from "axios";

interface FieldPayment {
  id: string;
  name: string;
  location: string;
  totalIncome: number;
  todayIncome: number;
  vat: string;
  serviceFee: string;
  extra25: string;
  owner: { id: string; name: string };
}

const PaymentsPage: React.FC = () => {
  const [fields, setFields] = useState<FieldPayment[]>([]);
  const [selectedField, setSelectedField] = useState<string | null>(null);

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    const res = await axios.get("/api/payments/dashboard");
    setFields(res.data);
  };

  const columns = [
    { title: "Field", dataIndex: "name", key: "name" },
    { title: "Location", dataIndex: "location", key: "location" },
    { title: "Total Income", dataIndex: "totalIncome", key: "totalIncome" },
    { title: "Today's Income", dataIndex: "todayIncome", key: "todayIncome" },
    { title: "VAT (15%)", dataIndex: "vat", key: "vat" },
    { title: "Service Fee (10%)", dataIndex: "serviceFee", key: "serviceFee" },
    { title: "Extra 25%", dataIndex: "extra25", key: "extra25" },
  ];

  const filteredField = selectedField
    ? fields.filter((f) => f.id === selectedField)
    : fields;

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 20 }}>
        <Col>
          <Select
            placeholder="Select Field"
            style={{ width: 250 }}
            value={selectedField}
            onChange={(value) => setSelectedField(value)}
            allowClear
          >
            {fields.map((f) => (
              <Select.Option key={f.id} value={f.id}>
                {f.name}
              </Select.Option>
            ))}
          </Select>
        </Col>
      </Row>

      <Table
        columns={columns}
        dataSource={filteredField}
        rowKey="id"
        pagination={false}
      />
    </div>
  );
};

export default PaymentsPage;
