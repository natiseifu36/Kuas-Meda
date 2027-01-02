// frontend/src/components/navigation/Navbar.tsx
import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button, Drawer } from "antd";
import { MenuOutlined, CloseOutlined } from "@ant-design/icons";

const Navbar: React.FC = () => {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(
    localStorage.getItem("theme") === "dark",
  );

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add("dark");
    else root.classList.remove("dark");
    localStorage.setItem("theme", darkMode ? "dark" : "light");
    window.dispatchEvent(new Event("theme-change"));
  }, [darkMode]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const isActive = (path: string) =>
    location.pathname === path
      ? "text-green-600 dark:text-green-400"
      : "text-gray-700 dark:text-gray-200 hover:text-green-600 dark:hover:text-green-400";

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <>
      <nav className="sticky top-0 z-50 border-b border-gray-200 bg-white/90 backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
          <Link
            to="/"
            onClick={closeMenu}
            className="shrink-0 text-xl font-bold tracking-tight text-green-600 dark:text-green-400 sm:text-2xl"
          >
            ⚽ KuasMeda
          </Link>

          <div className="hidden items-center space-x-8 font-medium md:flex">
            <Link to="/" className={isActive("/")}>Home</Link>
            <a href="/#about" className={isActive("/#about")}>About</a>
            <a href="/#services" className={isActive("/#services")}>Services</a>
            <a href="/#contact" className={isActive("/#contact")}>Contact</a>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Button
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => setDarkMode((value) => !value)}
              className="hidden sm:inline-flex"
            >
              {darkMode ? "☀️" : "🌙"}
            </Button>

            <div className="hidden items-center gap-2 md:flex">
              <Link to="/register"><Button>Register</Button></Link>
              <Link to="/booknow">
                <Button type="primary" className="font-semibold">Book Now</Button>
              </Link>
            </div>

            <Link to="/booknow" className="md:hidden">
              <Button type="primary" size="middle" className="font-semibold">Book Now</Button>
            </Link>
            <Button
              type="text"
              aria-label="Open navigation menu"
              icon={<MenuOutlined />}
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden"
            />
          </div>
        </div>
      </nav>

      <Drawer
        title={
          <div className="flex items-center justify-between">
            <span className="font-bold text-green-700 dark:text-green-400">⚽ KuasMeda</span>
            <Button
              type="text"
              aria-label="Close navigation menu"
              icon={<CloseOutlined />}
              onClick={closeMenu}
            />
          </div>
        }
        placement="right"
        open={mobileMenuOpen}
        onClose={closeMenu}
        closable={false}
        width={300}
        styles={{ body: { padding: "20px 24px" } }}
      >
        <div className="flex flex-col gap-6 text-base font-medium">
          <Link to="/" onClick={closeMenu} className={isActive("/")}>Home</Link>
          <a href="/#about" onClick={closeMenu} className="text-gray-700 hover:text-green-600 dark:text-gray-200">About</a>
          <a href="/#services" onClick={closeMenu} className="text-gray-700 hover:text-green-600 dark:text-gray-200">Services</a>
          <a href="/#contact" onClick={closeMenu} className="text-gray-700 hover:text-green-600 dark:text-gray-200">Contact</a>
          <div className="border-t border-gray-200 pt-5 dark:border-slate-700">
            <Link to="/register" onClick={closeMenu} className="block">
              <Button block>Register</Button>
            </Link>
            <Link to="/booknow" onClick={closeMenu} className="mt-3 block">
              <Button type="primary" block>Book Now</Button>
            </Link>
          </div>
          <Button block onClick={() => setDarkMode((value) => !value)}>
            {darkMode ? "☀️ Switch to light mode" : "🌙 Switch to dark mode"}
          </Button>
        </div>
      </Drawer>
    </>
  );
};

export default Navbar;
