import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

async function testEmail() {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: false, // true for 465, false for 587
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    tls: { rejectUnauthorized: false }, // sometimes needed for dev
  });

  try {
    const info = await transporter.sendMail({
      from: process.env.FROM_EMAIL,
      to: process.env.SMTP_USER, // send to yourself for testing
      subject: "Test Email",
      text: "This is a test email from backend.",
    });

    console.log("Email sent:", info.response);
  } catch (err) {
    console.error("Email failed:", err);
  }
}

testEmail();
