// frontend/src/components/booking/PaymentCodeStep.tsx
import React, { useState } from "react";
import { Input, Button, Card } from "antd";
import { useBooking } from "../../hooks/useBooking";

export default function PaymentCodeStep() {
  const { verifyCode } = useBooking();
  const [code, setCode] = useState("");

  const handleVerify = () => {
    verifyCode(code);
  };

  return (
    <Card className="shadow-md dark:bg-slate-800 dark:border-slate-700 dark:text-gray-100">
      <h3 className="text-lg font-bold mb-4">Enter OTP Code</h3>

      <Input
        placeholder="Enter 6-digit code"
        maxLength={6}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        className="rounded-md dark:bg-slate-700 dark:text-gray-100"
      />

      <Button type="primary" onClick={handleVerify} block className="mt-4">
        Verify Code
      </Button>
    </Card>
  );
}
