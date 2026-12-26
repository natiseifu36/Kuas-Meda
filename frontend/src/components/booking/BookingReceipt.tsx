// frontend/src/components/booking/BookingReceipt.tsx
import React from "react";
import { Button, Result } from "antd";
import { useBooking } from "../../hooks/useBooking";
import { resolvePaymentDetails } from "../../utils/paymentCalc";

interface Props { onFinish: () => void; }

export default function BookingReceipt({ onFinish }: Props) {
  const { slot, userInfo, bookingId } = useBooking();
  const payment = resolvePaymentDetails(slot);
  const fieldLabel = slot?.fieldName || slot?.fieldId || "Selected Field";
  const startDate = slot?.startTime ? slot.startTime instanceof Date ? slot.startTime : new Date(slot.startTime) : null;
  const endDate = slot?.endTime ? slot.endTime instanceof Date ? slot.endTime : new Date(slot.endTime) : null;

  return (
    <Result
      status="info"
      title="Email Verified — Booking Pending Payment"
      subTitle={
        <div className="space-y-2 text-gray-700 dark:text-gray-200">
          <p>Your email is verified and the time slot is temporarily held. Your booking is not confirmed until Telebirr payment is independently verified.</p>
          <p><strong>Booking reference:</strong> {bookingId || "N/A"}</p>
          <p><strong>Name:</strong> {userInfo?.fullName}</p>
          <p><strong>Field:</strong> {fieldLabel}</p>
          <p><strong>Date:</strong> {startDate?.toLocaleDateString() || "N/A"}</p>
          <p><strong>Time:</strong> {startDate?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) || "N/A"} - {endDate?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) || "N/A"}</p>
          {payment && (
            <>
              <p className="font-bold">Total Price: {payment.total.toFixed(2)} ETB</p>
              <div className="text-sm text-gray-600 dark:text-gray-300">
                <p>Amount: {payment.amount.toFixed(2)} ETB</p>
                <p>VAT: {payment.vat.toFixed(2)} ETB</p>
                <p>Service Charge: {payment.serviceCharge.toFixed(2)} ETB</p>
              </div>
            </>
          )}
        </div>
      }
      extra={[<Button type="primary" key="finish" onClick={onFinish}>Finish</Button>]}
      className="dark:bg-slate-800 dark:text-gray-100"
    />
  );
}
