// frontend/src/components/booking/BookingForm.tsx
import React, { useEffect } from "react";
import { Form, Input, Button, Checkbox } from "antd";
import { useBooking } from "../../hooks/useBooking";

export default function BookingForm() {
  const { submitUserInfo, userInfo, slot, setSlot } = useBooking();
  const [form] = Form.useForm();

  useEffect(() => {
    if (userInfo) form.setFieldsValue(userInfo);
  }, [userInfo, form]);

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={(values) => submitUserInfo({ ...values, termsAccepted: true })}
      className="space-y-4"
      initialValues={{ termsAccepted: false }}
    >
      <Form.Item
        label="Full Name"
        name="fullName"
        rules={[{ required: true, whitespace: true, message: "Please enter your full name." }]}
      >
        <Input autoComplete="name" maxLength={100} />
      </Form.Item>

      <Form.Item
        label="Email"
        name="email"
        rules={[
          { required: true, message: "Please enter your email." },
          { type: "email", message: "Please enter a valid email." },
        ]}
      >
        <Input autoComplete="email" maxLength={254} />
      </Form.Item>

      <Form.Item
        label="Ethiopian Phone Number"
        name="phone"
        rules={[
          { required: true, message: "Please enter your phone number." },
          { pattern: /^(\+251|0)9\d{8}$/, message: "Use 09XXXXXXXX or +2519XXXXXXXX." },
        ]}
      >
        <Input autoComplete="tel" placeholder="09XXXXXXXX" maxLength={13} />
      </Form.Item>

      <Form.Item
        label="Additional Phone (optional)"
        name="additionalPhone"
        rules={[
          { pattern: /^(\+251|0)9\d{8}$/, message: "Use 09XXXXXXXX or +2519XXXXXXXX." },
        ]}
      >
        <Input placeholder="09XXXXXXXX" maxLength={13} />
      </Form.Item>

      <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 dark:bg-amber-950/30 dark:border-amber-700">
        {slot?.isOpponentJoinable ? (
          <>
            <strong>You're joining a team that needs opponents.</strong>
            <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">Your booking is automatically charged at 50% of the normal total, including VAT and service charge. No approval is needed.</p>
          </>
        ) : (
          <>
            <Checkbox
              checked={Boolean(slot?.needsOpponents)}
              onChange={(event) => { if (slot) setSlot({ ...slot, needsOpponents: event.target.checked }); }}
            >
              <strong>We need opponents</strong>
            </Checkbox>
            <p className="mt-1 ml-6 text-sm text-gray-700 dark:text-gray-300">
              Tick this if you want another team to join your match. Your booking payment will be 50% of the normal total.
            </p>
          </>
        )}
      </div>

      <Form.Item
        name="termsAccepted"
        valuePropName="checked"
        rules={[{
          validator: (_, value) => value
            ? Promise.resolve()
            : Promise.reject(new Error("You must accept the booking terms.")),
        }]}
      >
        <Checkbox>I agree to the Kuas-Meda booking terms and conditions.</Checkbox>
      </Form.Item>

      <Button type="primary" htmlType="submit" block className="mt-2">
        Continue
      </Button>
    </Form>
  );
}
