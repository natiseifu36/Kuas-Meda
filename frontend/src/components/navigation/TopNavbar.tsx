// frontend/src/components/TopNavbar.tsx

import React from "react";
import { Layout, Avatar, Dropdown, MenuProps } from "antd";
import { UserOutlined, LogoutOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useLoginStore } from "../../store/loginStore";

const { Header } = Layout;

const TopNavbar: React.FC = () => {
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
    <Header className="flex items-center justify-between bg-white dark:bg-gray-800 px-6 shadow-sm">
      <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
        Dashboard
      </h1>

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
