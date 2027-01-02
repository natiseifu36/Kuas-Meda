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
} from "@ant-design/icons";
import { useNavigate, useLocation } from "react-router-dom";
import { useLoginStore } from "../../store/loginStore";

const { Sider } = Layout;

interface SidebarProps { mobileOpen: boolean; onMobileClose: () => void; }

const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onMobileClose }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useLoginStore();

  const fieldDashboardMatch = location.pathname.match(/^\/([^/]+)\/dashboard(?:\/.*)?$/);
  const dashboardPrefix = user?.role === "Owner" && fieldDashboardMatch ? `/${fieldDashboardMatch[1]}/dashboard` : "/dashboard";

  // Define all menu items
  const menuItems = [
    { key: "/dashboard", icon: <DashboardOutlined />, label: "Dashboard" },
    { key: "/dashboard/owners", icon: <UserOutlined />, label: "Owners" },
    { key: "/dashboard/fields", icon: <FieldTimeOutlined />, label: "Fields" },
    { key: "/dashboard/bookings", icon: <BookOutlined />, label: "Bookings" },
    { key: "/dashboard/payments", icon: <DollarOutlined />, label: "Payments" },
    {
      key: "/dashboard/issues",
      icon: <ExclamationCircleOutlined />,
      label: "Issues",
    },
    { key: "/dashboard/agents", icon: <TeamOutlined />, label: "Agents" },
    { key: "/dashboard/inspections", icon: <FieldTimeOutlined />, label: "Field Inspections" },
  ];

  // Filter menu items based on role
  const filteredMenuItems = menuItems.filter((item) => {
    if (!user) return false;
    if (user.role === "Admin") return item.key !== "/dashboard/inspections";
    if (user.role === "Owner") {
      // Only show dashboard and fields, bookings, payments
      return [
        "/dashboard",
        "/dashboard/fields",
        "/dashboard/bookings",
        "/dashboard/payments",
        "/dashboard/issues",
      ].includes(item.key);
    }
    if (user.role === "Agent") {
      // Only show dashboard, fields, issues
      return ["/dashboard", "/dashboard/inspections", "/dashboard/issues"].includes(
        item.key,
      );
    }
    return true; // Admin sees all
  });

  const handleNavigate = (key: string) => {
    const destination = dashboardPrefix === "/dashboard" ? key : `${dashboardPrefix}${key.slice("/dashboard".length)}`;
    navigate(destination);
    onMobileClose();
  };
  const selectedMenuKey = dashboardPrefix === "/dashboard" ? location.pathname : location.pathname.replace(dashboardPrefix, "/dashboard");
  const menu = (
    <Menu theme="dark" mode="inline" selectedKeys={[selectedMenuKey]}
      onClick={(e) => handleNavigate(e.key)} items={filteredMenuItems} className="border-0" />
  );
  return (
    <>
      <Sider width={232} breakpoint="lg" collapsedWidth={0} trigger={null} className="hidden lg:block">
        <div className="px-5 py-6 text-lg font-bold tracking-tight text-white">Kuas-Meda</div>
        {menu}
      </Sider>
      <Drawer title={<span className="font-bold text-green-700">Kuas-Meda</span>}
        placement="left" open={mobileOpen} onClose={onMobileClose} width={280}
        className="mobile-dashboard-drawer"
        styles={{ body: { padding: 0, background: "#001529" }, header: { borderBottom: 0 } }}>
        {menu}
      </Drawer>
    </>
  );
};

export default Sidebar;
