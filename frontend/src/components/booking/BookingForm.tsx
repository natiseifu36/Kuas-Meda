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
      onFinish={(values) => submitUserInfo(values)}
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
          { pattern: /^(\\+251|0)9\\d{8}$/, message: "Use 09XXXXXXXX or +2519XXXXXXXX." },
        ]}
      >
        <Input autoComplete="tel" placeholder="09XXXXXXXX" maxLength={13} />
      </Form.Item>

      <Form.Item
        label="Additional Phone (optional)"
        name="additionalPhone"
        rules={[
          { pattern: /^(\\+251|0)9\\d{8}$/, message: "Use 09XXXXXXXX or +2519XXXXXXXX." },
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

      <section className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-slate-600 dark:bg-slate-700/40">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h3 className="font-semibold">Temporary Booking Terms and Policies</h3>
          <span className="rounded bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">PLACEHOLDER — NOT FINAL</span>
        </div>
        <p className="mb-3 text-sm text-gray-700 dark:text-gray-300">
          This is temporary Lorem Ipsum text for testing the booking agreement flow. The final policies will replace this placeholder after Kuas-Meda collects and reviews the required information. This text is not the final cancellation, refund, or legal policy.
        </p>
        <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
          <div>
            <strong>1. Cancellation and refunds</strong>
            <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
          </div>
          <div>
            <strong>2. Rescheduling</strong>
            <p>Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
          </div>
          <div>
            <strong>3. Late arrival and no-shows</strong>
            <p>Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.</p>
          </div>
          <div>
            <strong>4. Opponent bookings</strong>
            <p>Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.</p>
          </div>
          <div>
            <strong>5. Payments and booking confirmation</strong>
            <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer nec odio. Praesent libero. Sed cursus ante dapibus diam.</p>
          </div>
        </div>
      </section>

      <Form.Item
        name="termsAccepted"
        valuePropName="checked"
        rules={[{
          validator: (_, value) => value
            ? Promise.resolve()
            : Promise.reject(new Error("You must agree to the temporary booking terms to continue.")),
        }]}
      >
        <Checkbox>I have read and agree to the temporary Kuas-Meda Booking Terms and Policies (placeholder text).</Checkbox>
      </Form.Item>

      <Button type="primary" htmlType="submit" block className="mt-2">
        Continue
      </Button>
    </Form>
  );
}
