// frontend/src/components/forms/RegistrationForm.tsx
import React, { useState, useEffect, useCallback, useRef } from "react";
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
  const [agreementAccepted, setAgreementAccepted] = useState(false);
  const [agreementCanAccept, setAgreementCanAccept] = useState(false);
  const [agreementLoading, setAgreementLoading] = useState(false);
  const agreementContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    form.setFieldsValue({
      fields: [{ slotDurationMinutes: 60, minBookingSlots: 1, maxBookingSlots: 4 }],
      agreementAccepted: false,
    });
    setAgreementAccepted(false);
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

  const openAgreement = () => {
    if (!agreement) return;
    setAgreementCanAccept(false);
    setAgreementOpen(true);
  };

  const handleAgreementScroll = () => {
    const element = agreementContentRef.current;
    if (element && element.scrollTop + element.clientHeight >= element.scrollHeight - 8) {
      setAgreementCanAccept(true);
    }
  };

  const handleAgreementOpenChange = (open: boolean) => {
    if (!open) return;
    requestAnimationFrame(() => {
      const element = agreementContentRef.current;
      if (element && element.scrollHeight <= element.clientHeight + 8) {
        setAgreementCanAccept(true);
      }
    });
  };

  const acceptAgreement = () => {
    form.setFieldsValue({ agreementAccepted: true });
    setAgreementAccepted(true);
    setAgreementOpen(false);
    message.success("Owner agreement accepted. You can continue your registration.");
  };

  const stepItems = [
    { key: "owner", title: "Owner Info" },
    { key: "field", title: "Field Info" },
  ];

  const next = async () => {
    try {
      if (currentStep === 0) {
        const values = await form.validateFields(["full_name", "email", "phone"]);
        setFormData(() => ({ ...values }));
      }
      setCurrentStep(currentStep + 1);
    } catch {
      // Validation failed; stay on the current step.
    }
  };

  const prev = () => setCurrentStep(currentStep - 1);

  const handleFinish = async (values: any) => {
    const finalValues = { ...formData, ...values };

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
              <Button type="primary" onClick={next}>Next</Button>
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
              <div className="flex flex-col items-start gap-3">
                <Button onClick={openAgreement} loading={agreementLoading} disabled={!agreement}>
                  Read agreement
                </Button>
                <Checkbox
                  checked={agreementAccepted}
                  disabled={!agreement}
                  onChange={(event) => {
                    if (event.target.checked) {
                      openAgreement();
                    } else {
                      setAgreementAccepted(false);
                      form.setFieldsValue({ agreementAccepted: false });
                    }
                  }}
                >
                  I have read and agree to the Owner Terms and Agreement
                </Checkbox>
                {!agreementAccepted && (
                  <Typography.Text type="secondary">Read the agreement in the popup, then select this checkbox by accepting it.</Typography.Text>
                )}
              </div>
              <Form.Item
                name="agreementAccepted"
                valuePropName="checked"
                rules={[{ validator: (_, value) => value ? Promise.resolve() : Promise.reject(new Error("You must accept the approved agreement.")) }]}
                noStyle
              >
                <Checkbox className="hidden" />
              </Form.Item>
              {agreement && <Typography.Text type="secondary">Agreement version: {agreement.version}</Typography.Text>}
            </div>
            <div className="flex justify-between mt-4">
              <Button onClick={prev}>Previous</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>Register</Button>
            </div>
          </>
        )}
      </Form>

      <Modal
        title={agreement ? `Owner Terms and Agreement — Version ${agreement.version}` : "Owner Terms and Agreement"}
        open={agreementOpen}
        onCancel={() => setAgreementOpen(false)}
        afterOpenChange={handleAgreementOpenChange}
        width={760}
        centered
        footer={[
          <Button key="cancel" onClick={() => setAgreementOpen(false)}>Cancel</Button>,
          <Button key="accept" type="primary" onClick={acceptAgreement} disabled={!agreementCanAccept}>
            I Agree and Continue
          </Button>,
        ]}
      >
        {agreement?.version.startsWith("TEST-LOREM-") && (
          <Alert className="mb-3" type="warning" showIcon
            message="Temporary test agreement — not legally binding"
            description="This placeholder is only for testing the registration flow. It will be replaced with the approved owner agreement." />
        )}
        <div
          ref={agreementContentRef}
          onScroll={handleAgreementScroll}
          className="max-h-[60vh] overflow-y-auto whitespace-pre-wrap leading-7 rounded-lg border border-gray-200 p-4 dark:border-slate-600"
        >
          {agreement?.content || "No approved agreement is currently available."}
        </div>
        <Typography.Text type="secondary" className="mt-2 block">
          Scroll to the end of the agreement to enable “I Agree and Continue”.
        </Typography.Text>
      </Modal>
    </div>
  );
};

export default RegistrationForm;
