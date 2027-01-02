// frontend/src/components/TopNavbar.tsx

import React from "react";
import { Layout, Avatar, Dropdown, MenuProps, Button } from "antd";
import { UserOutlined, LogoutOutlined, MenuOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useLoginStore } from "../../store/loginStore";

const { Header } = Layout;

interface TopNavbarProps { onMenuClick: () => void; }

const TopNavbar: React.FC<TopNavbarProps> = ({ onMenuClick }) => {
  const navigate = useNavigate();
  const user = useLoginStore((state) => state.user);
  const logout = useLoginStore((state) => state.logout);

  const handleMenuClick: MenuProps["onClick"] = ({ key }) => {
    if (key === "logout") {
      logout();
      navigate("/login");
    }

    if (key === "profile") {
      navigate("/dashboard/profile");
    }
  };

  const items: MenuProps["items"] = [
    { key: "profile", label: "Profile", icon: <UserOutlined /> },
    { key: "logout", label: "Logout", icon: <LogoutOutlined /> },
  ];

  return (
    <Header className="dashboard-topbar flex items-center justify-between gap-3 bg-white px-3 shadow-sm dark:bg-gray-800 sm:px-5 lg:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <Button type="text" aria-label="Open navigation menu" icon={<MenuOutlined />} onClick={onMenuClick} className="lg:hidden" />
        <h1 className="truncate text-lg font-semibold text-gray-900 dark:text-white sm:text-xl">Dashboard</h1>
      </div>

      <Dropdown
        menu={{ items, onClick: handleMenuClick }}
        placement="bottomRight"
      >
        <div className="flex items-center gap-2 cursor-pointer text-gray-900 dark:text-white">
          <Avatar icon={<UserOutlined />} />
          <span className="hidden sm:block">{user?.name || "User"}</span>
        </div>
      </Dropdown>
    </Header>
  );
};

export default TopNavbar;
