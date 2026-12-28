// frontend/src/components/Navbar.tsx
import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "antd";

const Navbar: React.FC = () => {
  const location = useLocation();

  const [darkMode, setDarkMode] = useState(
    localStorage.getItem("theme") === "dark",
  );

  // Toggle dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add("dark");
    else root.classList.remove("dark");
    localStorage.setItem("theme", darkMode ? "dark" : "light");
    window.dispatchEvent(new Event("theme-change"));
  }, [darkMode]);

  const isActive = (path: string) =>
    location.pathname === path
      ? "text-green-600 dark:text-green-400"
      : "hover:text-green-600";

  return (
    <nav className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-gray-200 dark:border-slate-700">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link
          to="/"
          className="text-2xl font-bold text-green-600 dark:text-green-400"
        >
          ⚽ KuasMeda
        </Link>

        <div className="hidden md:flex items-center space-x-8 text-gray-700 dark:text-gray-300 font-medium">
          <Link to="/" className={isActive("/")}>
            Home
          </Link>
          <a href="#about" className="hover:text-green-600">
            About
          </a>
          <a href="#services" className="hover:text-green-600">
            Services
          </a>
          <a href="#contact" className="hover:text-green-600">
            Contact
          </a>
        </div>

        <div className="flex items-center space-x-2">
          <Button onClick={() => setDarkMode(!darkMode)}>
            {darkMode ? "☀️" : "🌙"}
          </Button>

          <Link to="/login">
            <Button size="small">Login</Button>
          </Link>

          <Link to="/register" className="ml-1">
            <Button size="small"><span className="hidden sm:inline">Owner Registration</span><span className="sm:hidden">Register</span></Button>
          </Link>

          <Link to="/booknow">
            <Button type="primary" size="small">Book Now</Button>
          </Link>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
