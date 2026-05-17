// frontend/src/components/booking/BookingReview.tsx
import React from "react";
import { Card, Button } from "antd";
import { useBooking } from "../../hooks/useBooking";

export default function BookingReview() {
  const { slot, userInfo, setStep, confirmBooking } = useBooking();
  const totalPrice = Number(slot?.payment?.total ?? slot?.price ?? 0);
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

      {/* Payment breakdown if available */}
      {slot?.payment ? (
        <div className="mt-4">
          <p className="text-green-600 font-bold">
            Total Payment: {totalPrice.toFixed(2)} ETB
          </p>
          <div className="text-sm text-gray-600 dark:text-gray-300">
            <p>Amount: {slot.payment.amount.toFixed(2)} ETB</p>
            <p>VAT: {slot.payment.vat.toFixed(2)} ETB</p>
            <p>Service Charge: {slot.payment.serviceCharge.toFixed(2)} ETB</p>
          </div>
        </div>
      ) : (
        <p className="text-green-600 font-bold mt-4">
          Total Price: {totalPrice.toFixed(2)} ETB
        </p>
      )}

      <div className="flex gap-2 mt-6">
        <Button onClick={goBack}>Back</Button>
        <Button type="primary" onClick={confirmBooking} block>
          Confirm Booking
        </Button>
      </div>
    </Card>
  );
}
