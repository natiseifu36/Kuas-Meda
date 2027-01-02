// frontend/src/components/booking/PaymentCodeStep.tsx
import React, { useEffect, useState } from "react";
import { Input, Button, Card, Typography, Alert } from "antd";
import { useBooking } from "../../hooks/useBooking";

export default function PaymentCodeStep() {
  const { verifyCode, resendCode, userInfo, codeExpiresInSeconds, resendAfterSeconds } = useBooking();
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendIn, setResendIn] = useState(resendAfterSeconds);
  const [expiresIn, setExpiresIn] = useState(codeExpiresInSeconds);

  useEffect(() => {
    if (resendIn <= 0 && expiresIn <= 0) return;
    const timer = window.setInterval(() => {
      setResendIn(value => Math.max(0, value - 1));
      setExpiresIn(value => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendIn > 0 || expiresIn > 0]);

  const handleVerify = async () => {
    if (!/^\d{6}$/.test(code) || submitting) return;
    setSubmitting(true);
    try {
      await verifyCode(code);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (resending || resendIn > 0) return;
    setResending(true);
    try {
      const result = await resendCode();
      setCode("");
      setResendIn(result?.resendAfterSeconds ?? 60);
      setExpiresIn(result?.codeExpiresInSeconds ?? 600);
    } catch (error: any) {
      // Respect a server-side cooldown if the request reached the API, but do not
      // start a new timer when the email provider itself rejects the message.
      const match = String(error?.message || "").match(/Please wait (\d+) seconds/i);
      if (match) setResendIn(Number(match[1]));
    } finally {
      setResending(false);
    }
  };

  const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <Card className="shadow-md dark:bg-slate-800 dark:border-slate-700 dark:text-gray-100">
      <h3 className="text-lg font-bold mb-3">Confirm your booking</h3>
      <Alert
        className="mb-4"
        type={expiresIn > 0 ? "info" : "warning"}
        showIcon
        message={expiresIn > 0 ? "Your selected slot(s) are temporarily reserved" : "Your temporary slot reservation has expired"}
        description={expiresIn > 0
          ? `These slots are held exclusively for you. Other customers cannot book them while you verify your email. Your reservation expires in ${formatTime(expiresIn)} unless you complete verification or resend the code.`
          : "The temporary reservation has ended and the slots may now be available to other customers. Please start a new booking to select an available time."}
      />
      <Typography.Paragraph>
        Check {userInfo?.email ? <strong>{userInfo.email}</strong> : "your email"} for the six-digit code.
      </Typography.Paragraph>
      <Input
        aria-label="Six-digit booking code"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="000000"
        maxLength={6}
        value={code}
        onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
        className="rounded-md dark:bg-slate-700 dark:text-gray-100"
      />
      <Button
        type="primary"
        onClick={handleVerify}
        loading={submitting}
        disabled={code.length !== 6 || submitting || expiresIn <= 0}
        block
        className="mt-4"
      >
        Verify Code
      </Button>
      <div className="mt-4 flex flex-col gap-2">
        <Typography.Text type="secondary">
          {expiresIn > 0 ? `Reservation and code expire in ${formatTime(expiresIn)}.` : "Your verification session expired. Start the booking again to request a new code."}
        </Typography.Text>
        <Button onClick={handleResend} loading={resending} disabled={resending || resendIn > 0 || expiresIn <= 0} block>
          {resendIn > 0 ? `Send code again in ${formatTime(resendIn)}` : "Send code again"}
        </Button>
      </div>
      <Typography.Text type="secondary" className="block mt-3 text-xs">
        Verifying this code approves your booking and marks its payment as approved. No Telebirr payment step is required.
      </Typography.Text>
    </Card>
  );
}
