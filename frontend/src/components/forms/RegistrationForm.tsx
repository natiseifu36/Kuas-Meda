// frontend/src/components/forms/RegistrationForm.tsx
import React, { useState, useEffect } from "react";
import { Form, Button, Steps, message } from "antd";
import UserField from "../ui/UserList";
import FieldList from "../ui/FieldList";
import { useRegistrationForm } from "../../hooks/useRegistrationForm";

const RegistrationForm: React.FC = () => {
  const { form, onFinish } = useRegistrationForm();
  const [submitting, setSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<any>({}); // <-- store step values

  useEffect(() => {
    form.setFieldsValue({ fields: [{ hasFloodlights: false, hasShower: false, hasLockerRoom: false, slotDurationMinutes: 60, minBookingSlots: 1, maxBookingSlots: 4 }] });
  }, [form]);

  const stepItems = [
    { key: "owner", title: "Owner Info" },
    { key: "field", title: "Field Info" },
  ];

  const next = async () => {
    try {
      if (currentStep === 0) {
        // validate step 0 fields and get their values
        const values = await form.validateFields([
          "full_name",
          "email",
          "phone",
        ]);
        setFormData(() => ({ ...values }));
      }
      setCurrentStep(currentStep + 1);
    } catch {
      // validation failed, stay on the same step
    }
  };

  const prev = () => setCurrentStep(currentStep - 1);

  const handleFinish = async (values: any) => {
    const finalValues = { ...formData, ...values }; // combine step 0 and step 1 values

    if (!finalValues.fields || finalValues.fields.length === 0) {
      message.error("You must add at least one field.");
      return;
    }

    setSubmitting(true);
    try {
      await onFinish(finalValues);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-white dark:bg-slate-800 rounded-2xl shadow-xl transition-colors duration-300">
      <Steps current={currentStep} items={stepItems} className="mb-6" />

      <Form form={form} layout="vertical" onFinish={handleFinish}>
        {currentStep === 0 && (
          <>
            <UserField />
            <div className="flex justify-end mt-4">
              <Button type="primary" onClick={next}>
                Next
              </Button>
            </div>
          </>
        )}

        {currentStep === 1 && (
          <>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Field Information
            </h3>
            <FieldList />
            <div className="flex justify-between mt-4">
              <Button onClick={prev}>Previous</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>
                Register
              </Button>
            </div>
          </>
        )}
      </Form>
    </div>
  );
};

export default RegistrationForm;
