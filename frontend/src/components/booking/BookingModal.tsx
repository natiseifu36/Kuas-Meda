// frontend/src/components/booking/BookingModal.tsx
import React from "react";
import { Modal, Steps } from "antd";
import { useBooking } from "../../hooks/useBooking";
import BookingForm from "./BookingForm";
import BookingReview from "./BookingReview";
import PaymentCodeStep from "./PaymentCodeStep";
import BookingReceipt from "./BookingReceipt";

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function BookingModal({ open, onClose }: Props) {
  const { step, reset } = useBooking();

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      footer={null}
      width={600}
      centered
      bodyStyle={{ padding: "24px" }}
      className="dark:bg-slate-800 dark:text-gray-100"
    >
      <Steps
        current={step}
        size="small"
        items={[
          { title: "Information" }, // Step 0
          { title: "Review" }, // Step 1
          { title: "Verify Reservation" }, // Step 2
          { title: "Receipt" }, // Step 3
        ]}
        className="mb-6"
      />

      <div className="mt-4">
        {step === 0 && <BookingForm />}
        {step === 1 && <BookingReview />}
        {step === 2 && <PaymentCodeStep />}
        {step === 3 && <BookingReceipt onFinish={handleClose} />}
      </div>
    </Modal>
  );
}
