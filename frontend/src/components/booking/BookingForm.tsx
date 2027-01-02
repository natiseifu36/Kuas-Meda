// frontend/src/components/booking/BookingForm.tsx
import React, { useEffect, useRef, useState } from "react";
import { Form, Input, Button, Checkbox, Modal, Alert, Typography } from "antd";
import { useBooking } from "../../hooks/useBooking";

const BOOKING_TERMS = [
  {
    heading: "1. Cancellation and refunds",
    content: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
  },
  {
    heading: "2. Rescheduling",
    content: "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
  },
  {
    heading: "3. Late arrival and no-shows",
    content: "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
  },
  {
    heading: "4. Opponent bookings",
    content: "Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
  },
  {
    heading: "5. Payments and booking confirmation",
    content: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer nec odio. Praesent libero. Sed cursus ante dapibus diam.",
  },
];

export default function BookingForm() {
  const { submitUserInfo, userInfo, slot, setSlot } = useBooking();
  const [form] = Form.useForm();
  const [termsOpen, setTermsOpen] = useState(false);
  const [termsCanAccept, setTermsCanAccept] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const termsContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (userInfo) {
      form.setFieldsValue(userInfo);
      setTermsAccepted(userInfo.termsAccepted === true);
    } else {
      form.setFieldsValue({ termsAccepted: false });
      setTermsAccepted(false);
    }
  }, [userInfo, form]);

  const openTerms = () => {
    setTermsCanAccept(false);
    setTermsOpen(true);
  };

  const handleTermsScroll = () => {
    const element = termsContentRef.current;
    if (element && element.scrollTop + element.clientHeight >= element.scrollHeight - 8) {
      setTermsCanAccept(true);
    }
  };

  const handleTermsOpenChange = (open: boolean) => {
    if (!open) return;
    requestAnimationFrame(() => {
      const element = termsContentRef.current;
      if (element && element.scrollHeight <= element.clientHeight + 8) {
        setTermsCanAccept(true);
      }
    });
  };

  const acceptTerms = () => {
    form.setFieldsValue({ termsAccepted: true });
    setTermsAccepted(true);
    setTermsOpen(false);
  };

  return (
    <>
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

        <section className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-slate-600 dark:bg-slate-700/40">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">Booking Terms and Policies</h3>
            <span className="rounded bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">TEMPORARY PLACEHOLDER</span>
          </div>
          <p className="mb-3 text-sm text-gray-700 dark:text-gray-300">
            Review the temporary booking policies before continuing. The current Lorem Ipsum content is only for testing and is not the final cancellation, refund, or legal policy.
          </p>
          <div className="flex flex-col items-start gap-3">
            <Button onClick={openTerms}>Read agreement</Button>
            <Checkbox
              checked={termsAccepted}
              onChange={(event) => {
                if (event.target.checked) {
                  openTerms();
                } else {
                  setTermsAccepted(false);
                  form.setFieldsValue({ termsAccepted: false });
                }
              }}
            >
              I have read and agree to the Kuas-Meda Booking Terms and Policies
            </Checkbox>
            {!termsAccepted && (
              <Typography.Text type="secondary">Read the agreement in the popup, then select this checkbox by accepting it.</Typography.Text>
            )}
          </div>
          <Form.Item
            name="termsAccepted"
            valuePropName="checked"
            rules={[{
              validator: (_, value) => value
                ? Promise.resolve()
                : Promise.reject(new Error("You must agree to the temporary booking terms to continue.")),
            }]}
            noStyle
          >
            <Checkbox className="hidden" />
          </Form.Item>
        </section>

        <Button type="primary" htmlType="submit" block className="mt-2">
          Continue
        </Button>
      </Form>

      <Modal
        title="Kuas-Meda Booking Terms and Policies"
        open={termsOpen}
        onCancel={() => setTermsOpen(false)}
        afterOpenChange={handleTermsOpenChange}
        width={720}
        centered
        footer={[
          <Button key="cancel" onClick={() => setTermsOpen(false)}>Cancel</Button>,
          <Button key="accept" type="primary" onClick={acceptTerms} disabled={!termsCanAccept}>
            I Agree and Continue
          </Button>,
        ]}
      >
        <Alert
          className="mb-3"
          type="warning"
          showIcon
          message="Temporary placeholder — not final legal terms"
          description="This Lorem Ipsum text is being used only to test the agreement flow. The final policies will replace it after Kuas-Meda collects and reviews the required information."
        />
        <div
          ref={termsContentRef}
          onScroll={handleTermsScroll}
          className="max-h-[60vh] overflow-y-auto space-y-4 rounded-lg border border-gray-200 p-4 dark:border-slate-600"
        >
          {BOOKING_TERMS.map((section) => (
            <section key={section.heading}>
              <Typography.Text strong>{section.heading}</Typography.Text>
              <p className="mt-1 text-sm leading-6 text-gray-700 dark:text-gray-300">{section.content}</p>
            </section>
          ))}
        </div>
        <Typography.Text type="secondary" className="mt-2 block">
          Scroll to the end of the agreement to enable “I Agree and Continue”.
        </Typography.Text>
      </Modal>
    </>
  );
}
