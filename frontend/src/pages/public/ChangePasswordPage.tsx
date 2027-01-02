// frontend/src/pages/public/ChangePasswordPage.tsx
import React, { useState } from "react";
import { Form, Input, Button, message } from "antd";
import { changePasswordService } from "../../services/changePassword.service";
import { useLocation, useNavigate } from "react-router-dom";

const ChangePasswordPage: React.FC = () => {
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = new URLSearchParams(location.search).get("returnTo");
  const safeReturnTo = returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/dashboard";

  const handleChangePassword = async (values: any) => {
    setSubmitting(true);
    try {
      await changePasswordService({
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
      });
      message.success("Password changed successfully!");
      navigate(`/login?returnTo=${encodeURIComponent(safeReturnTo)}`);
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed to change password");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-900 transition-colors duration-300">
      <Form
        onFinish={handleChangePassword}
        layout="vertical"
        className="w-full max-w-md bg-white dark:bg-slate-800 p-10 rounded-2xl shadow-xl"
      >
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          Change Password
        </h2>

        <Form.Item
          label="Current Password"
          name="oldPassword"
          rules={[{ required: true }]}
        >
          <Input.Password />
        </Form.Item>

        <Form.Item
          label="New Password"
          name="newPassword"
          rules={[{ required: true }]}
        >
          <Input.Password />
        </Form.Item>

        <Form.Item
          label="Confirm New Password"
          name="confirmPassword"
          dependencies={["newPassword"]}
          rules={[
            { required: true, message: "Confirm your new password" },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue("newPassword") === value)
                  return Promise.resolve();
                return Promise.reject(new Error("Passwords do not match"));
              },
            }),
          ]}
        >
          <Input.Password />
        </Form.Item>

        <Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={submitting}
            block
            className="h-11 rounded-lg"
          >
            Change Password
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
};

export default ChangePasswordPage;
