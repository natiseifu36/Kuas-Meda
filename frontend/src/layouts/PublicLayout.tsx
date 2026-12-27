// frontend/src/layouts/PublicLayout.tsx
import React from "react";
import { Outlet } from "react-router-dom";
import Navbar from "../components/navigation/Navbar";

const PublicLayout: React.FC = () => {
  return (
    <div
      className="min-h-screen bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-gray-100 transition-colors duration-300"
    >
      {/* Navbar will toggle dark mode */}
      <Navbar />

      <main className="p-4">
        <Outlet />
      </main>
    </div>
  );
};

export default PublicLayout;