// frontend/src/components/booking/BookingReceipt.tsx
import React from "react";
import { Button, Result } from "antd";
import { useBooking } from "../../hooks/useBooking";

interface Props {
  onFinish: () => void;
}

export default function BookingReceipt({ onFinish }: Props) {
  const { slot, userInfo } = useBooking();

  const handleFinish = () => {
    onFinish();
    window.location.reload();
  };

  return (
    <Result
      status="success"
      title="Booking Confirmed!"
      subTitle={
        <div className="space-y-2 text-gray-700 dark:text-gray-200">
          <p>
            <strong>Name:</strong> {userInfo?.fullName}
          </p>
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
          <p className="text-green-600 font-bold">
            Total Price: {slot?.price.toFixed(2)} ETB
          </p>
        </div>
      }
      extra={[
        <Button type="primary" key="finish" onClick={handleFinish}>
          Finish
        </Button>,
      ]}
      className="dark:bg-slate-800 dark:text-gray-100"
    />
  );
}
