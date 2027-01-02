// frontend/src/pages/dashboard/PaymentsPage.tsx
import React, { useEffect, useState } from "react";
import {
  Table,
  Tag,
  Card,
  Row,
  Col,
  Statistic,
  DatePicker,
  Select,
  Input,
  message,
} from "antd";
import dayjs, { Dayjs } from "dayjs";
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend } from "recharts";
import { getPayments } from "../../services/payment.service";
import { useLoginStore } from "../../store/loginStore";
import { useParams } from "react-router-dom";

const { RangePicker } = DatePicker;

interface Payment {
  id: string;
  amount: number;
  serviceCharge: number;
  total: number;
  status: string;
  createdAt: string;
  booking: {
    user: { full_name: string } | null;
    customerFullName: string;
    customerEmail: string;
    customerPhone: string;
    field: {
      id?: string;
      field_name: string;
      owner?: { id?: string };
      ownerId?: string;
    };
    date?: string;
    paymentCode?: string;
  };
}

const PaymentPage: React.FC = () => {
  const { fieldSlug } = useParams<{ fieldSlug?: string }>();
  const user = useLoginStore((state) => state.user);
  const role = user?.role as "Admin" | "Owner" | undefined;
  const isAdmin = role === "Admin";
  const isOwner = role === "Owner";

  const [data, setData] = useState<Payment[]>([]);
  const [filtered, setFiltered] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "CONFIRMED" | "PENDING" | "FAILED"
  >("ALL");
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>(null);
  const [fieldFilter, setFieldFilter] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const res = await getPayments(isOwner ? { fieldSlug } : undefined);
      if (Array.isArray(res)) {
        setData(res);
        setFiltered(res);
      } else {
        console.error("Payments API did not return an array", res);
        message.error("Unexpected payments response");
      }
    } catch (err: any) {
      console.error(err);
      message.error("Failed to fetch payments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [fieldSlug, isOwner]);

  const getPaymentDate = (p: Payment) => p.booking?.date ?? p.createdAt;
  const getFieldKey = (p: Payment) =>
    p.booking?.field?.id ?? p.booking?.field?.field_name ?? "unknown";
  const normalizeStatus = (status: string) => status?.toUpperCase?.() ?? status;
  const isPaymentOwnedByUser = (p: Payment, ownerId: string) => {
    const ownerFromField =
      p.booking?.field?.owner?.id ?? p.booking?.field?.ownerId;
    return ownerFromField === ownerId;
  };

  // Safe filtering effect
  useEffect(() => {
    let temp = Array.isArray(data) ? [...data] : [];

    if (isOwner && user?.id) {
      temp = temp.filter((p) => isPaymentOwnedByUser(p, user.id));
    }

    if (fieldFilter !== "ALL") {
      temp = temp.filter((p) => getFieldKey(p) === fieldFilter);
    }

    if (statusFilter !== "ALL") {
      temp = temp.filter((p) => normalizeStatus(p.status) === statusFilter);
    }

    if (searchTerm.trim()) {
      const query = searchTerm.trim().toLowerCase();
      temp = temp.filter((p) => [
        p.booking?.customerFullName,
        p.booking?.customerEmail,
        p.booking?.customerPhone,
        p.booking?.user?.full_name,
        p.booking?.field?.field_name,
      ].some((value) => String(value || "").toLowerCase().includes(query)));
    }

    if (dateRange) {
      temp = temp.filter((p) => {
        const date = dayjs(getPaymentDate(p));
        const start = dayjs(dateRange[0]);
        const end = dayjs(dateRange[1]);
        return (
          (date.isAfter(start, "day") || date.isSame(start, "day")) &&
          (date.isBefore(end, "day") || date.isSame(end, "day"))
        );
      });
    }

    setFiltered(temp);
  }, [statusFilter, dateRange, fieldFilter, searchTerm, data, isOwner, user?.id]);

  const fieldOptions = (() => {
    if (!data.length) return [];

    const temp = [...data];
    const base =
      isOwner && user?.id
        ? temp.filter((p) => isPaymentOwnedByUser(p, user.id))
        : temp;

    const map = new Map<string, string>();
    for (const p of base) {
      const key = getFieldKey(p);
      const name = p.booking?.field?.field_name ?? "Unknown Field";
      if (!map.has(key)) map.set(key, name);
    }

    const opts = Array.from(map.entries()).map(([key, name]) => ({
      label: name,
      value: key,
    }));

    if (isAdmin) {
      return [{ label: "All Fields", value: "ALL" }, ...opts];
    }
    return [{ label: "All Your Fields", value: "ALL" }, ...opts];
  })();

  // Only confirmed payments for stats and admin table
  const confirmedPayments = filtered.filter(
    (p) => normalizeStatus(p.status) === "CONFIRMED",
  );

  // Admin Table Aggregation (grouped by field)
  const adminTableData = (() => {
    if (!isAdmin) return [];

    const grouped = filtered.reduce(
      (acc, curr) => {
        const fieldKey = getFieldKey(curr);
        const fieldName = curr.booking?.field?.field_name ?? "Unknown Field";

        if (!acc[fieldKey]) {
          acc[fieldKey] = {
            fieldKey,
            fieldName,
            totalRevenue: 0,
            totalProfit: 0,
            totalTransactions: 0,
            pendingTransactions: 0,
            failedTransactions: 0,
            details: [],
          };
        }

        // Revenue/profit include confirmed payments only; the detail list
        // respects the selected status filter so pending records remain visible.
        if (normalizeStatus(curr.status) === "CONFIRMED") {
          acc[fieldKey].totalRevenue += Number(curr.total ?? 0);
          acc[fieldKey].totalProfit += Number(curr.serviceCharge ?? 0);
          acc[fieldKey].totalTransactions += 1;
        } else if (normalizeStatus(curr.status) === "PENDING") {
          acc[fieldKey].pendingTransactions += 1;
        } else if (normalizeStatus(curr.status) === "FAILED") {
          acc[fieldKey].failedTransactions += 1;
        }
        acc[fieldKey].details.push(curr);

        return acc;
      },
      {} as Record<
        string,
        {
          fieldKey: string;
          fieldName: string;
          totalRevenue: number;
          totalProfit: number;
          totalTransactions: number;
          pendingTransactions: number;
          failedTransactions: number;
          details: Payment[];
        }
      >,
    );

    return Object.values(grouped);
  })();

  // Stats
  const totalRevenue = confirmedPayments.reduce(
    (sum, p) => sum + Number(isAdmin ? (p.total ?? 0) : (p.amount ?? 0)),
    0,
  );
  const totalProfit = confirmedPayments.reduce(
    (sum, p) => sum + Number(p.serviceCharge ?? 0),
    0,
  );
  const totalTransactions = confirmedPayments.length;

  // Chart Data
  const chartData = Object.values(
    confirmedPayments.reduce(
      (acc: Record<string, any>, curr) => {
        const date = dayjs(getPaymentDate(curr)).format("YYYY-MM-DD");
        if (!acc[date]) acc[date] = { date, revenue: 0, profit: 0 };

        acc[date].revenue += Number(
          isAdmin ? (curr.total ?? 0) : (curr.amount ?? 0),
        );
        acc[date].profit += Number(curr.serviceCharge ?? 0);
        return acc;
      },
      {} as Record<string, { date: string; revenue: number; profit: number }>,
    ),
  ).sort((a, b) => dayjs(a.date).unix() - dayjs(b.date).unix());

  const ownerColumns = [
    {
      title: "Date",
      render: (_: any, r: Payment) =>
        dayjs(getPaymentDate(r)).format("YYYY-MM-DD"),
    },
    { title: "Amount", render: (_: any, r: Payment) => `ETB ${r.amount}` },
    {
      title: "Status",
      render: (_: any, r: Payment) => {
        const normalized = normalizeStatus(r.status);
        const color =
          normalized === "CONFIRMED"
            ? "green"
            : normalized === "PENDING"
              ? "orange"
              : "red";
        return <Tag color={color}>{normalized}</Tag>;
      },
    },
    {
      title: "User",
      render: (_: any, r: Payment) =>
        r.booking?.customerFullName ?? r.booking?.user?.full_name ?? "-",
    },
    {
      title: "Payment code",
      render: (_: any, r: Payment) =>
        r.booking?.paymentCode ?? (r as any).paymentCode ?? "-",
    },
  ];

  const adminDetailColumns = [
    { title: "Date", render: (_: unknown, r: Payment) => dayjs(getPaymentDate(r)).format("YYYY-MM-DD") },
    { title: "Customer", render: (_: unknown, r: Payment) => r.booking?.customerFullName ?? r.booking?.user?.full_name ?? "—" },
    { title: "Total paid", render: (_: unknown, r: Payment) => `ETB ${Number(r.total ?? 0)}` },
    { title: "Status", render: (_: unknown, r: Payment) => <Tag color={normalizeStatus(r.status) === "CONFIRMED" ? "green" : "orange"}>{normalizeStatus(r.status)}</Tag> },
    { title: "Payment code", render: (_: unknown, r: Payment) => r.booking?.paymentCode ?? (r as any).paymentCode ?? "—" },
  ];

  const adminColumns = [
    { title: "Field Name", dataIndex: "fieldName", key: "fieldName" },
    {
      title: "Total Revenue",
      dataIndex: "totalRevenue",
      key: "totalRevenue",
      render: (v: number) => `ETB ${Number(v)}`,
    },
    {
      title: "Total Transactions",
      dataIndex: "totalTransactions",
      key: "totalTransactions",
    },
    {
      title: "Pending",
      dataIndex: "pendingTransactions",
      key: "pendingTransactions",
    },
    {
      title: "Failed",
      dataIndex: "failedTransactions",
      key: "failedTransactions",
    },
    {
      title: "Confirmed Profit",
      dataIndex: "totalProfit",
      key: "totalProfit",
      render: (v: number) => `ETB ${Number(v)}`,
    },
  ];

  return (
    <div className="w-full min-w-0 space-y-5">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-semibold">Payment Analytics</h2>
        <p className="text-gray-500 text-sm">Revenue & Profit insights</p>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm flex flex-wrap gap-4 items-center">
        <RangePicker
          value={dateRange}
          onChange={(values) =>
            setDateRange(values ? (values as [Dayjs, Dayjs]) : null)
          }
          className="min-w-0 flex-1"
        />
        <Select
          placeholder={isAdmin ? "Filter by field" : "Your fields"}
          allowClear
          value={fieldFilter}
          onChange={(val) => setFieldFilter(val ?? "ALL")}
          options={fieldOptions}
          className="w-full sm:w-64"
        />
        <Select
          placeholder="Status"
          allowClear
          onChange={(val) => setStatusFilter((val as any) ?? "ALL")}
          className="w-full sm:w-44"
          value={statusFilter}
          options={[
            { label: "All", value: "ALL" },
            { label: "Confirmed", value: "CONFIRMED" },
            { label: "Pending", value: "PENDING" },
            { label: "Failed", value: "FAILED" },
          ]}
        />
      </div>

      {/* Stats */}
      <Row gutter={16} className="mt-4">
        <Col xs={24} md={isAdmin ? 8 : 12}>
          <Card>
            <Statistic title="Revenue" value={totalRevenue} />
          </Card>
        </Col>
        {isAdmin && (
          <Col xs={24} md={8}>
            <Card>
              <Statistic title="Profit" value={totalProfit} />
            </Card>
          </Col>
        )}
        <Col xs={24} md={isAdmin ? 8 : 12}>
          <Card>
            <Statistic title="Transactions" value={totalTransactions} />
          </Card>
        </Col>
      </Row>

      {/* Chart */}
      <div className="w-full h-[300px] bg-gray-50 dark:bg-slate-950 rounded border border-dashed border-gray-200 dark:border-slate-700 flex items-center justify-center">
        {chartData.length > 0 ? (
          <LineChart width={900} height={300} data={chartData}>
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="revenue"
              stroke="#1890ff"
              strokeWidth={3}
              name="Revenue"
            />
            {isAdmin && (
              <Line
                type="monotone"
                dataKey="profit"
                stroke="#52c41a"
                strokeWidth={3}
                name="Profit"
              />
            )}
          </LineChart>
        ) : (
          <div className="text-center text-gray-400 p-6">
            No chart data available
          </div>
        )}
      </div>

      {/* Admin grouped by field */}
      {isAdmin && (
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm">
          <Table
            rowKey={(record) => record.fieldKey}
            columns={adminColumns}
            dataSource={adminTableData}
            pagination={{ pageSize: 8 }}
            loading={loading}
            expandable={{
              expandRowByClick: true,
              expandedRowRender: (record) => (
                <Table
                  rowKey={(r) => r.id}
                  columns={adminDetailColumns}
                  dataSource={record.details}
                  pagination={false}
                  scroll={{ x: "max-content" }}
                  locale={{ emptyText: "No transactions in this field" }}
                />
              ),
            }}
            locale={{ emptyText: "No transactions available" }}
          />
        </div>
      )}

      {/* Owner transactions */}
      {isOwner && (
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm">
          <h3 className="mb-4 font-medium">Transactions</h3>
          <Table
            rowKey={(record) => record.id}
            columns={ownerColumns}
            dataSource={filtered}
            pagination={{ pageSize: 8 }}
            loading={loading}
            scroll={{ x: "max-content" }}
            locale={{ emptyText: "No transactions available" }}
          />
        </div>
      )}
    </div>
  );
};

export default PaymentPage;
