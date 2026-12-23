// frontend/src/components/booking/PaymentCodeStep.tsx
import React, { useState } from "react";
import { Input, Button, Card, Typography } from "antd";
import { useBooking } from "../../hooks/useBooking";

export default function PaymentCodeStep() {
  const { verifyCode } = useBooking();
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleVerify = async () => {
    if (!/^\\d{6}$/.test(code)) return;
    setSubmitting(true);
    try {
      await verifyCode(code);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="shadow-md dark:bg-slate-800 dark:border-slate-700 dark:text-gray-100">
      <h3 className="text-lg font-bold mb-3">Enter your six-digit code</h3>
      <Typography.Paragraph>
        Check the email address you provided. Enter the code Kuas-Meda sent you within 10 minutes.
      </Typography.Paragraph>
      <Input
        aria-label="Six-digit booking code"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="000000"
        maxLength={6}
        value={code}
        onChange={(event) => setCode(event.target.value.replace(/\\D/g, "").slice(0, 6))}
        className="rounded-md dark:bg-slate-700 dark:text-gray-100"
      />
      <Button
        type="primary"
        onClick={handleVerify}
        loading={submitting}
        disabled={code.length !== 6}
        block
        className="mt-4"
      >
        Verify Code
      </Button>
      <Typography.Text type="secondary" className="block mt-3 text-xs">
        This code completes the Kuas-Meda booking verification step. It does not independently confirm a Telebirr transfer.
      </Typography.Text>
    </Card>
  );
}
