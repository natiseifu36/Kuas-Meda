// frontend/src/components/booking/BookingReview.tsx
import React, { useState } from "react";
import { Card, Button } from "antd";
import { useBooking } from "../../hooks/useBooking";
import { resolvePaymentDetails } from "../../utils/paymentCalc";

export default function BookingReview() {
  const { slot, userInfo, setStep, confirmBooking } = useBooking();
  const payment = resolvePaymentDetails(slot);
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await confirmBooking();
    } finally {
      setSubmitting(false);
    }
  };
  const fieldLabel =
    slot?.fieldName ||
    (slot as any)?.field_name ||
    (slot as any)?.field?.field_name ||
    slot?.fieldId ||
    "Selected Field";

  const goBack = () => setStep(0);

  return (
    <Card className="shadow-md dark:bg-slate-800 dark:border-slate-700 dark:text-gray-100">
      <h3 className="text-lg font-bold mb-4">Booking Summary</h3>

      <p>
        <strong>Full Name:</strong> {userInfo?.fullName}
      </p>
      <p>
        <strong>Email:</strong> {userInfo?.email}
      </p>
      <p>
        <strong>Phone:</strong> {userInfo?.phone}
      </p>
      {userInfo?.additionalPhone && (
        <p>
          <strong>Additional Phone:</strong> {userInfo.additionalPhone}
        </p>
      )}
      <hr className="my-4 border-slate-300 dark:border-slate-600" />
      <p>
        <strong>Field:</strong> {fieldLabel}
      </p>
      {slot?.needsOpponents && (
        <p className="mt-2 rounded-lg bg-amber-50 p-3 font-semibold text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
          {slot.isOpponentJoinable ? "Joining an existing match — 50% booking payment applied." : "We need opponents — 50% booking payment applied."}
        </p>
      )}
      <p>
        <strong>Date:</strong>{" "}
        {slot?.startTime instanceof Date
          ? slot.startTime.toLocaleDateString()
          : new Date(slot?.startTime || "").toLocaleDateString()}
      </p>
      <p>
        <strong>Time:</strong>{" "}
        {slot?.startTime instanceof Date
          ? slot.startTime.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          : new Date(slot?.startTime || "").toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}{" "}
        -{" "}
        {slot?.endTime instanceof Date
          ? slot.endTime.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          : new Date(slot?.endTime || "").toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
      </p>

      {payment && (
        <div className="mt-4">
          <p className="text-green-600 font-bold">
            Total Price: {payment.total.toFixed(2)} ETB
          </p>
          <div className="text-sm text-gray-600 dark:text-gray-300">
            <p>Amount: {payment.amount.toFixed(2)} ETB</p>
            <p>VAT: {payment.vat.toFixed(2)} ETB</p>
            <p>Service Charge: {payment.serviceCharge.toFixed(2)} ETB</p>
          </div>
        </div>
      )}

      <div className="flex gap-2 mt-6">
        <Button onClick={goBack}>Back</Button>
        <Button type="primary" onClick={handleConfirm} loading={submitting} disabled={submitting} block>
          Confirm Booking
        </Button>
      </div>
    </Card>
  );
}
