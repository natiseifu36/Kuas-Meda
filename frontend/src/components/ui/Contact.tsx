// frontend/src/components/ui/Contact.tsx
import React from "react";
import { Form, Input, Button, message, Card, Row, Col } from "antd";

const { TextArea } = Input;

const ContactSection: React.FC = () => {
  const [form] = Form.useForm();

  const onFinish = (values: any) => {
    console.log("Contact Form Data:", values);
    message.success("Your message has been sent successfully!");
    form.resetFields();
  };

  return (
    <section
      id="contact"
      className="py-20 px-5 bg-gray-50 dark:bg-slate-900 transition-colors duration-300 scroll-mt-24 py-16"
    >
      <div className="max-w-3xl mx-auto">
        <h2 className="text-3xl font-semibold text-center mb-2 text-gray-900 dark:text-gray-100">
          Contact Us
        </h2>

        <p className="text-center mb-10 text-gray-600 dark:text-gray-300 text-base">
          Have questions or want to get in touch? Send us a message and our team
          will respond shortly.
        </p>

        <Card
          className="rounded-xl shadow-lg bg-white dark:bg-slate-800 transition-colors duration-300"
          bodyStyle={{ padding: "2rem" }}
        >
          <Form
            form={form}
            layout="vertical"
            onFinish={onFinish}
            requiredMark={false}
          >
            <Row gutter={16}>
              <Col xs={24} md={12}>
                <Form.Item
                  label="Full Name"
                  name="fullName"
                  rules={[
                    { required: true, message: "Please enter your full name" },
                  ]}
                >
                  <Input
                    placeholder="Your full name"
                    size="large"
                    className="bg-gray-100 dark:bg-slate-700 text-gray-900 dark:text-gray-100 border-gray-300 dark:border-slate-600"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  label="Email"
                  name="email"
                  rules={[
                    { required: true, message: "Please enter your email" },
                    { type: "email", message: "Enter a valid email" },
                  ]}
                >
                  <Input
                    placeholder="Your email address"
                    size="large"
                    className="bg-gray-100 dark:bg-slate-700 text-gray-900 dark:text-gray-100 border-gray-300 dark:border-slate-600"
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              label="Message"
              name="message"
              rules={[{ required: true, message: "Please enter your message" }]}
            >
              <TextArea
                rows={5}
                placeholder="Write your message here..."
                className="bg-gray-100 dark:bg-slate-700 text-gray-900 dark:text-gray-100 border-gray-300 dark:border-slate-600"
              />
            </Form.Item>

            <Form.Item className="text-center mt-5">
              <Button
                type="primary"
                htmlType="submit"
                size="large"
                className="px-10 rounded-md"
              >
                Send Message
              </Button>
            </Form.Item>
          </Form>
        </Card>
      </div>
    </section>
  );
};

export default ContactSection;
