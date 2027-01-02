// frontend/src/pages/dashboard/DashboardPage.tsx
import React, { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useLoginStore } from "../../store/loginStore";
import { useDashboardStore } from "../../store/useDashboardStore";
import DashboardCard from "../../components/ui/DashboardCard";
import { Spin, Alert } from "antd";

export default function DashboardPage() {
  const { fieldSlug } = useParams<{ fieldSlug?: string }>();
  const { user } = useLoginStore();
  const { data, fetchDashboard, loading, error } = useDashboardStore();

  useEffect(() => {
    fetchDashboard(fieldSlug);
  }, [fetchDashboard, fieldSlug]);

  if (!user) return <Alert type="error" title="No user logged in" />;
  if (loading) return <Spin size="large" className="m-6" />;
  if (error) return <Alert type="error" title={error} className="m-6" />;

  const role = user.role;
  const cards: { title: string; link: string; stats: any[] }[] = [];

  // Use backend counts directly for Owner & Agent
  const getFieldStats = () => {
    if (!data?.fields) return { totalFields: 0, booked: 0, notBooked: 0 };
    return {
      totalFields: data.fields.totalFields ?? 0,
      booked: data.fields.booked ?? 0,
      notBooked: data.fields.notBooked ?? 0,
    };
  };

  // Admin Dashboard
  if (role === "Admin") {
    cards.push(
      {
        title: "Owners",
        link: "/dashboard/owners",
        stats: [
          { label: "Total", value: data?.owners?.total ?? 0 },
          { label: "Pending", value: data?.owners?.pending ?? 0 },
          { label: "Approved", value: data?.owners?.approved ?? 0 },
          { label: "Rejected", value: data?.owners?.rejected ?? 0 },
        ],
      },
      {
        title: "Fields",
        link: "/dashboard/fields",
        stats: [
          { label: "Total", value: data?.fields?.totalFields ?? 0 },
          {
            label: "Registered today",
            value: data?.fields?.registeredToday ?? 0,
          },
        ],
      },
      {
        title: "Bookings today",
        link: "/dashboard/bookings",
        stats: [
          { label: "Total slots", value: data?.bookings?.totalSlotsToday ?? 0 },
          { label: "Booked", value: data?.bookings?.bookedToday ?? 0 },
          { label: "Unbooked", value: data?.bookings?.unBookedToday ?? 0 },
          { label: "Missed", value: data?.bookings?.missedToday ?? 0 },
        ],
      },
      {
        title: "Payments",
        link: "/dashboard/payments",
        stats: [
          { label: "Today (ETB)", value: data?.payments?.todayIncome ?? 0 },
          { label: "Week (ETB)", value: data?.payments?.weekIncome ?? 0 },
          { label: "Total (ETB)", value: data?.payments?.totalIncome ?? 0 },
          { label: "Profit (ETB)", value: data?.payments?.profit ?? 0 },
        ],
      },
      {
        title: "Issues",
        link: "/dashboard/issues",
        stats: [
          { label: "Total", value: data?.issues?.totalIssues ?? 0 },
          { label: "Resolved", value: data?.issues?.resolved ?? 0 },
          { label: "In progress", value: data?.issues?.inProgress ?? 0 },
        ],
      },
      {
        title: "Owner Agreement",
        link: "/dashboard/owner-agreement",
        stats: [{ label: "Manage", value: "Approved terms" }],
      },
      {
        title: "Agents",
        link: "/dashboard/agents",
        stats: [
          { label: "Total agents", value: data?.agents?.totalAgents ?? 0 },
          { label: "Assigned today", value: data?.agents?.assignedToday ?? 0 },
        ],
      },
    );
  }

  // Owner Dashboard
  if (role === "Owner") {
    const stats = getFieldStats();
    cards.push(
      {
        title: "My Fields",
        link: "/dashboard/fields",
        stats: [
          { label: "Total", value: stats.totalFields },
          { label: "Booked today", value: stats.booked },
          { label: "Unbooked today", value: stats.notBooked },
        ],
      },
      {
        title: "My Bookings today",
        link: "/dashboard/bookings",
        stats: [
          { label: "Total slots", value: data?.bookings?.totalSlotsToday ?? 0 },
          { label: "Booked", value: data?.bookings?.bookedToday ?? 0 },
          { label: "Unbooked", value: data?.bookings?.unBookedToday ?? 0 },
          { label: "Missed", value: data?.bookings?.missedToday ?? 0 },
        ],
      },
      {
        title: "Earnings",
        link: "/dashboard/payments",
        stats: [
          { label: "Today (ETB)", value: data?.payments?.todayIncome ?? 0 },
          { label: "Week (ETB)", value: data?.payments?.weekIncome ?? 0 },
          { label: "Total (ETB)", value: data?.payments?.totalIncome ?? 0 },
        ],
      },
      {
        title: "Issues",
        link: "/dashboard/issues",
        stats: [
          { label: "Total", value: data?.issues?.totalIssues ?? 0 },
          { label: "Resolved", value: data?.issues?.resolved ?? 0 },
          { label: "In progress", value: data?.issues?.inProgress ?? 0 },
        ],
      },
    );
  }

  // Agent Dashboard
  if (role === "Agent") {
    const stats = getFieldStats();
    cards.push(
      {
        title: "Field Inspections",
        link: "/dashboard/inspections",
        stats: [
          { label: "Workflow", value: "Inspect and verify" },
          { label: "Owner visit", value: "Agreement + training" },
        ],
      },
      {
        title: "Assigned Field Inspections",
        link: "/dashboard/inspections",
        stats: [
          { label: "Total assigned", value: stats.totalFields },
          { label: "Booked today", value: stats.booked },
          { label: "Unbooked today", value: stats.notBooked },
        ],
      },
      {
        title: "Issues",
        link: "/dashboard/issues",
        stats: [
          { label: "Total", value: data?.issues?.totalIssues ?? 0 },
          { label: "Resolved", value: data?.issues?.resolved ?? 0 },
          { label: "In progress", value: data?.issues?.inProgress ?? 0 },
        ],
      },
    );
  }

  if (role === "Owner" && fieldSlug) {
    const fieldDashboardBase = `/${fieldSlug}/dashboard`;
    cards.forEach((card) => {
      if (card.link.startsWith("/dashboard")) {
        card.link = `${fieldDashboardBase}${card.link.slice("/dashboard".length)}`;
      }
    });
  }

  return (
    <div className="w-full min-w-0 bg-slate-100/60 text-slate-900 dark:bg-slate-900 dark:text-slate-100">
      <h1 className="text-2xl font-bold mb-6">{role} Dashboard</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
        {cards.map((card, idx) => (
          <DashboardCard
            key={idx}
            title={card.title}
            link={card.link}
            stats={card.stats}
          />
        ))}
      </div>
    </div>
  );
}
