// frontend/src/layouts/AdminLayout.tsx
import React, { useState } from "react";
import { Layout } from "antd";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/navigation/Sidebar";
import TopNavbar from "../components/navigation/TopNavbar";
import Footer from "../components/navigation/Footer"; // ✅ import your footer

const { Content } = Layout;

const AdminLayout: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  return (
    <Layout className="dashboard-shell" style={{ minHeight: "100vh", height: "100dvh", overflow: "hidden" }}>
      <Sidebar mobileOpen={mobileMenuOpen} onMobileClose={() => setMobileMenuOpen(false)} />

      <Layout
        style={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <TopNavbar onMenuClick={() => setMobileMenuOpen(true)} />

        <Content
          className="dashboard-content p-6 bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          style={{
            flex: 1,
            minHeight: 0,
            overflow: "auto",
            display: "block",
          }}
        >
          <Outlet /> {/* nested routes render here */}
        </Content>

        <Footer /> 
      </Layout>
    </Layout>
  );
};

export default AdminLayout;