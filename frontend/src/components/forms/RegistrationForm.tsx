// frontend/src/components/forms/RegistrationForm.tsx
import React, { useState, useEffect, useCallback } from "react";
import { Form, Button, Steps, message, Modal, Checkbox, Alert, Typography } from "antd";
import baseAPI from "../../api/baseAPI";
import UserField from "../ui/UserList";
import FieldList from "../ui/FieldList";
import { useRegistrationForm } from "../../hooks/useRegistrationForm";

const RegistrationForm: React.FC = () => {
  const { form, onFinish } = useRegistrationForm();
  const [submitting, setSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<any>({});
  const [agreement, setAgreement] = useState<{version:string;content:string}|null>(null);
  const [agreementOpen, setAgreementOpen] = useState(false);
  const [agreementViewed, setAgreementViewed] = useState(false);
  const [agreementLoading, setAgreementLoading] = useState(false);

  useEffect(() => {
    // Facility answers start blank so the owner must explicitly confirm Yes or No.
    form.setFieldsValue({ fields: [{ slotDurationMinutes: 60, minBookingSlots: 1, maxBookingSlots: 4 }] });
  }, [form]);

  const loadAgreement = useCallback(async () => {
    setAgreementLoading(true);
    try {
      const response = await baseAPI.get<{version:string;content:string}>("/public/owner-agreement");
      setAgreement(response.data);
    } catch (error: any) {
      message.error(error.response?.data?.message || "The approved owner agreement is not available yet.");
    } finally {
      setAgreementLoading(false);
    }
  }, []);

  useEffect(() => { void loadAgreement(); }, [loadAgreement]);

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

    if (!agreement) {
      message.error("The approved owner agreement is not available. Registration cannot continue yet.");
      return;
    }
    if (!finalValues.agreementAccepted) {
      message.error("Read and accept the owner agreement before registering.");
      return;
    }
    finalValues.agreementVersion = agreement.version;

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
            <Alert className="my-4" type="info" showIcon
              message="Agent assignment uses the football field location. Add latitude and longitude when available for accurate nearest-agent matching; if omitted, an administrator will assign an agent." />
            <div className="rounded-xl border border-gray-200 dark:border-slate-600 p-4 space-y-3">
              <Typography.Text strong>Terms and Agreement</Typography.Text>
              {agreement?.version.startsWith("TEST-LOREM-") && (
                <Alert type="warning" showIcon
                  message="Temporary test agreement"
                  description="This Lorem Ipsum text is only a placeholder to test registration. It is not a legal agreement and will be replaced after the final terms are prepared." />
              )}
              <div><Button onClick={() => { setAgreementViewed(true); setAgreementOpen(true); }} loading={agreementLoading} disabled={!agreement}>
                Read temporary test agreement
              </Button></div>
              <Form.Item name="agreementAccepted" valuePropName="checked" rules={[{ validator: (_, value) => value ? Promise.resolve() : Promise.reject(new Error("You must accept the approved agreement.")) }]} noStyle>
                <Checkbox disabled={!agreementViewed}>I have viewed and accept this temporary agreement for registration testing only.</Checkbox>
              </Form.Item>
              {agreement && <Typography.Text type="secondary">Agreement version: {agreement.version}</Typography.Text>}
            </div>
            <div className="flex justify-between mt-4">
              <Button onClick={prev}>Previous</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>
                Register
              </Button>
            </div>
          </>
        )}
      </Form>
      <Modal title={agreement ? `Owner Terms and Agreement — Version ${agreement.version}` : "Owner Terms and Agreement"}
        open={agreementOpen} onCancel={() => setAgreementOpen(false)} footer={[
          <Button key="close" type="primary" onClick={() => setAgreementOpen(false)}>Close</Button>
        ]} width={760}>
        <div className="max-h-[60vh] overflow-y-auto whitespace-pre-wrap leading-7">
          {agreement?.content || "No approved agreement is currently available."}
        </div>
      </Modal>
    </div>
  );
};

export default RegistrationForm;
