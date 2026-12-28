// frontend/src/hooks/useRegistrationForm.ts
import { Form, message } from "antd";
import { useNavigate } from "react-router-dom";
import { registerUser } from "../services/registration.service";
import { useRegistrationStore } from "../store/useRegistrationStore";

export const useRegistrationForm = () => {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const { setUser, setFields, reset } = useRegistrationStore();

  const onFinish = async (values: any) => {
    // ✅ Map AntD form fields to backend fields
    const payload = {
      full_name: values.full_name,
      email: values.email,
      phone: values.phone,
      additional_phone: values.additional_phone || null,
      agreementVersion: values.agreementVersion,
      agreementAccepted: values.agreementAccepted === true,
      fields: values.fields || [],
    };

    // Save to local store (optional)
    setUser({
      full_name: payload.full_name,
      email: payload.email,
      phone: payload.phone,
      additional_phone: payload.additional_phone,
    });

    setFields(payload.fields);

    try {
      const data = await registerUser(payload); // send correct payload
      message.success("Registration successful!");
      reset();
      navigate("/");
    } catch (err: unknown) {
      console.error("Registration Error:", err);
      message.error(err instanceof Error ? err.message : "Failed to register");
    }
  };

  return { form, onFinish };
};
