// frontend/src/components/navigation/Sidebar.tsx
import React from "react";
import { Layout, Menu } from "antd";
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

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useLoginStore();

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

  return (
    <Sider width={220}>
      <div className="text-white text-xl font-bold p-4">⚽ Kuas-Meda</div>

      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[location.pathname]}
        onClick={(e) => navigate(e.key as string)}
        items={filteredMenuItems}
      />
    </Sider>
  );
};

export default Sidebar;
