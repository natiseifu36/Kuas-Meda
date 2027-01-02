// frontend/src/components/navigation/TopNavbar.tsx
import React from "react";
import { Layout, Avatar, Dropdown, MenuProps, Button } from "antd";
import { UserOutlined, LogoutOutlined, MenuOutlined, GlobalOutlined } from "@ant-design/icons";
import { useLocation, useNavigate } from "react-router-dom";
import { useLoginStore } from "../../store/loginStore";

const { Header } = Layout;

interface TopNavbarProps { onMenuClick: () => void; }

const TopNavbar: React.FC<TopNavbarProps> = ({ onMenuClick }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useLoginStore((state) => state.user);
  const logout = useLoginStore((state) => state.logout);

  const fieldDashboardMatch = location.pathname.match(/^\/([^/]+)\/dashboard(?:\/.*)?$/);
  const fieldSlug = user?.role === "Owner" ? fieldDashboardMatch?.[1] : undefined;
  const fieldDisplayName = fieldSlug
    ? fieldSlug.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ")
    : "";

  const pageTitle = user?.role === "Admin"
    ? "Admin Console"
    : user?.role === "Owner"
      ? fieldDisplayName ? `${fieldDisplayName} · Owner Portal` : "Owner Portal"
      : user?.role === "Agent"
        ? "Agent Workspace"
        : "Dashboard";

  const handleMenuClick: MenuProps["onClick"] = ({ key }) => {
    if (key === "logout") {
      logout();
      navigate("/login", { replace: true });
    }
  };

  const items: MenuProps["items"] = [
    { key: "logout", label: "Logout", icon: <LogoutOutlined /> },
  ];

  return (
    <Header className="dashboard-topbar flex items-center justify-between gap-3 bg-white px-3 shadow-sm dark:bg-gray-800 sm:px-5 lg:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <Button type="text" aria-label="Open navigation menu" icon={<MenuOutlined />} onClick={onMenuClick} className="lg:hidden" />
        <h1 className="truncate text-lg font-semibold text-gray-900 dark:text-white sm:text-xl">{pageTitle}</h1>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        {fieldSlug && (
          <Button
            icon={<GlobalOutlined />}
            onClick={() => navigate(`/${fieldSlug}`)}
            className="hidden sm:inline-flex"
          >
            View Website
          </Button>
        )}
        <Dropdown menu={{ items, onClick: handleMenuClick }} placement="bottomRight">
          <div className="flex cursor-pointer items-center gap-2 text-gray-900 dark:text-white">
            <Avatar icon={<UserOutlined />} />
            <span className="hidden sm:block">{user?.name || user?.email || "User"}</span>
          </div>
        </Dropdown>
      </div>
    </Header>
  );
};

export default TopNavbar;
