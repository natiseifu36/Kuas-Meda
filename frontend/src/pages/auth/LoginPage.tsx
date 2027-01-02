// frontend/src/pages/auth/LoginPage.tsx
import React from "react";
import { Form, Input, Button, Alert } from "antd";
import { useLogin } from "../../hooks/useLogin";
import { Link } from "react-router-dom";
import footballFieldImage from "../../assets/images/football_field.jpg";

const LoginPage: React.FC = () => {
  const { handleLogin, submitting, error } = useLogin();

  return (
    <div className="auth-screen min-h-screen grid md:grid-cols-2 bg-gray-50 dark:bg-slate-900 transition-colors duration-300">
      {/* Left Side - Image Section */}
      <div className="hidden md:flex relative">
        <img
          src={footballFieldImage}
          alt="football stadium"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center p-12">
          <div className="text-white max-w-md">
            <h1 className="text-4xl font-bold mb-6">Welcome Back ⚽</h1>
            <p className="text-lg text-gray-200">
              Log in and secure your next match before someone else books your
              favorite pitch.
            </p>
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="flex items-center justify-center px-4 py-8 sm:p-6">
        <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl transition-colors duration-300 dark:bg-slate-800 sm:p-10">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
            Login to Your Account
          </h2>

          {error && (
            <Alert title={error} type="error" showIcon className="mb-4" />
          )}

          <Form layout="vertical" onFinish={handleLogin} className="space-y-4">
            <Form.Item
              label="Email"
              name="email"
              rules={[{ required: true, message: "Please enter your email" }]}
            >
              <Input
                type="email"
                className="h-11 rounded-lg"
                placeholder="you@example.com"
              />
            </Form.Item>

            <Form.Item
              label="Password"
              name="password"
              rules={[
                { required: true, message: "Please enter your password" },
              ]}
            >
              <Input.Password
                className="h-11 rounded-lg"
                placeholder="Enter your password"
              />
            </Form.Item>

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                loading={submitting}
                block
                className="h-11 rounded-lg font-semibold shadow-sm"
              >
                Login
              </Button>
            </Form.Item>
          </Form>

          <p className="text-sm text-gray-600 dark:text-gray-400 mt-4 text-center">
            Don’t have an account?{" "}
            <Link to="/register" className="text-green-600 hover:underline">
              Register here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
