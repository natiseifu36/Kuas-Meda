// frontend/src/App.tsx
import React from "react";
import { Routes, Route } from "react-router-dom";
import { ConfigProvider, theme as antdTheme } from "antd";

import PublicLayout from "./layouts/PublicLayout";
import AdminLayout from "./layouts/AdminLayout";

import HomePage from "./pages/public/HomePage";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import ChangePasswordPage from "./pages/public/ChangePasswordPage";
import PublicBookingPage from "./pages/public/PublicBookingPage";


import DashboardPage from "./pages/dashboard/DashboardPage";
import FieldsPage from "./pages/dashboard/FieldsPage";
import OwnersPage from "./pages/dashboard/OwnersPage";
import BookingPage from"./pages/dashboard/BookingPage";
import IssuesPage from "./pages/dashboard/IssuesPage";
import PaymentsPage from "./pages/dashboard/PaymentsPage";
import AgentInspectionsPage from "./pages/dashboard/AgentInspectionsPage";
import AgentsPage from "./pages/dashboard/AgentsPage";
import OwnerAgreementPage from "./pages/dashboard/OwnerAgreementPage";
import EmployeeManagementPage from "./pages/dashboard/EmployeeManagementPage";
import EmployeeCheckInPage from "./pages/employee/EmployeeCheckInPage";

import ProtectedRoute from "./components/routes/ProtectedRoute";

function App() {
  const [isDark, setIsDark] = React.useState(
    localStorage.getItem("theme") === "dark",
  );

  React.useEffect(() => {
    const onThemeChange = () =>
      setIsDark(document.documentElement.classList.contains("dark"));

    window.addEventListener("theme-change", onThemeChange);
    return () => window.removeEventListener("theme-change", onThemeChange);
  }, []);

  return (
    <ConfigProvider
      theme={{
        algorithm: isDark ? antdTheme.darkAlgorithm : undefined,
      }}
    >
      <Routes>
        {/* PUBLIC */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />{" "}
        </Route>
        {/* AUTH */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/change-password" element={<ChangePasswordPage />} />
        <Route element={<ProtectedRoute allowedRoles={["Employee"]} />}>
          <Route path="/employee/check-in" element={<EmployeeCheckInPage />} />
        </Route>
        <Route path="/booknow" element={<PublicBookingPage />} />
        <Route path="/:fieldSlug" element={<PublicBookingPage />} />

        {/* PROTECTED DASHBOARD */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/:fieldSlug/dashboard" element={<ProtectedRoute allowedRoles={["Owner"]} />}>
              <Route index element={<DashboardPage />} />
              <Route path="fields" element={<FieldsPage />} />
              <Route path="bookings" element={<BookingPage />} />
              <Route path="payments" element={<PaymentsPage />} />
              <Route path="issues" element={<IssuesPage />} />
              <Route path="employees" element={<EmployeeManagementPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={["Admin", "Owner"]} />}>
              <Route path="/dashboard/fields" element={<FieldsPage />} />
              <Route path="/dashboard/bookings" element={<BookingPage />} />
              <Route path="/dashboard/payments" element={<PaymentsPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={["Admin", "Owner", "Agent"]} />}>
              <Route path="/dashboard/issues" element={<IssuesPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={["Agent"]} />}>
              <Route path="/dashboard/inspections" element={<AgentInspectionsPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={["Admin"]} />}>
              <Route path="/dashboard/owners" element={<OwnersPage />} />
              <Route path="/dashboard/agents" element={<AgentsPage />} />
              <Route path="/dashboard/owner-agreement" element={<OwnerAgreementPage />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </ConfigProvider>
  );
}

export default App;
