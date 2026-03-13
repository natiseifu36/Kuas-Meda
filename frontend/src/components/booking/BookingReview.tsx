// frontend/src/components/booking/BookingReview.tsx
import React from "react";
import { Card, Button } from "antd";
import { useBooking } from "../../hooks/useBooking";

export default function BookingReview() {
  const { slot, userInfo, setStep, confirmBooking } = useBooking();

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
        <strong>Field:</strong> {slot?.fieldName || "Selected Field"}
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
      <p className="text-green-600 font-bold mt-4">
        Total Price: {slot?.price} ETB
      </p>

      <div className="flex gap-2 mt-6">
        <Button onClick={goBack}>Back</Button>
        <Button type="primary" onClick={confirmBooking} block>
          Confirm Booking
        </Button>
      </div>
    </Card>
  );
}
