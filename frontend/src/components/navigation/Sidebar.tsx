// frontend/src/components/navigation/Sidebar.tsx
import React from "react";
import { Layout, Menu, Drawer } from "antd";
import {
  DashboardOutlined,
  UserOutlined,
  FieldTimeOutlined,
  BookOutlined,
  ExclamationCircleOutlined,
  DollarOutlined,
  TeamOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import { useNavigate, useLocation } from "react-router-dom";
import { useLoginStore } from "../../store/loginStore";

const { Sider } = Layout;

interface SidebarProps { mobileOpen: boolean; onMobileClose: () => void; }

const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onMobileClose }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useLoginStore();

  // The dashboard sidebar must never appear on public pages (home or field booking).
  // Only render it for the admin route or a field-specific owner dashboard route.
  const isDashboardPath =
    location.pathname === "/dashboard" ||
    location.pathname.startsWith("/dashboard/") ||
    /^\/[^/]+\/dashboard(?:\/|$)/.test(location.pathname);

  if (!isDashboardPath || !["Admin", "Owner", "Agent"].includes(user?.role ?? "")) {
    return null;
  }

  const fieldDashboardMatch = location.pathname.match(/^\/([^/]+)\/dashboard(?:\/.*)?$/);
  const isOwnerWebsite = user?.role === "Owner" && Boolean(fieldDashboardMatch);
  const dashboardPrefix = isOwnerWebsite ? `/${fieldDashboardMatch![1]}/dashboard` : "/dashboard";

  const adminItems = [
    { key: "/dashboard", icon: <DashboardOutlined />, label: "Overview" },
    { key: "/dashboard/owners", icon: <UserOutlined />, label: "Owners" },
    { key: "/dashboard/fields", icon: <FieldTimeOutlined />, label: "Fields" },
    { key: "/dashboard/bookings", icon: <BookOutlined />, label: "Bookings" },
    { key: "/dashboard/payments", icon: <DollarOutlined />, label: "Payments" },
    { key: "/dashboard/issues", icon: <ExclamationCircleOutlined />, label: "Issues" },
    { key: "/dashboard/agents", icon: <TeamOutlined />, label: "Agents" },
    { key: "/dashboard/owner-agreement", icon: <FileTextOutlined />, label: "Owner Agreement" },
  ];

  const ownerItems = [
    { key: "/dashboard", icon: <DashboardOutlined />, label: "Website Overview" },
    { key: "/dashboard/fields", icon: <FieldTimeOutlined />, label: "Website & Field Settings" },
    { key: "/dashboard/bookings", icon: <BookOutlined />, label: "Bookings" },
    { key: "/dashboard/payments", icon: <DollarOutlined />, label: "Earnings & Payments" },
    { key: "/dashboard/issues", icon: <ExclamationCircleOutlined />, label: "Customer Issues" },
    { key: "/dashboard/employees", icon: <TeamOutlined />, label: "Employees" },
  ];

  const agentItems = [
    { key: "/dashboard", icon: <DashboardOutlined />, label: "Overview" },
    { key: "/dashboard/inspections", icon: <FieldTimeOutlined />, label: "Field Inspections" },
    { key: "/dashboard/issues", icon: <ExclamationCircleOutlined />, label: "System Issues" },
  ];

  const menuItems = user?.role === "Admin"
    ? adminItems
    : user?.role === "Owner"
      ? ownerItems
      : user?.role === "Agent"
        ? agentItems
        : [];

  const handleNavigate = (key: string) => {
    const destination = dashboardPrefix === "/dashboard"
      ? key
      : `${dashboardPrefix}${key.slice("/dashboard".length)}`;
    navigate(destination);
    onMobileClose();
  };

  const selectedMenuKey = dashboardPrefix === "/dashboard"
    ? location.pathname
    : location.pathname.replace(dashboardPrefix, "/dashboard");

  const menu = (
    <Menu
      theme="dark"
      mode="inline"
      selectedKeys={[selectedMenuKey]}
      onClick={(e) => handleNavigate(e.key)}
      items={menuItems}
      className="border-0"
    />
  );

  const sidebarTitle = user?.role === "Admin"
    ? "Administration"
    : user?.role === "Owner"
      ? "My Field Website"
      : "Field Operations";

  return (
    <>
      <Sider width={248} breakpoint="lg" collapsedWidth={0} trigger={null} className="hidden lg:block">
        <div className="px-5 pb-2 pt-6 text-lg font-bold tracking-tight text-white">Kuas-Meda</div>
        <div className="px-5 pb-4 text-xs font-semibold uppercase tracking-wider text-slate-400">{sidebarTitle}</div>
        {menu}
      </Sider>
      <Drawer
        title={<span className="font-bold text-green-700">Kuas-Meda · {sidebarTitle}</span>}
        placement="left"
        open={mobileOpen}
        onClose={onMobileClose}
        width={280}
        className="mobile-dashboard-drawer"
        styles={{ body: { padding: 0, background: "#001529" }, header: { borderBottom: 0 } }}
      >
        {menu}
      </Drawer>
    </>
  );
};

export default Sidebar;
