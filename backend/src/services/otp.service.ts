// backend/src/services/otp.service.ts
import crypto from "crypto";

class OtpService {
  /** Generate a cryptographically secure numeric code with exactly the requested length. */
  generateOtp(length: number = 6): string {
    if (!Number.isInteger(length) || length < 4 || length > 9) {
      throw new Error("OTP length must be an integer between 4 and 9.");
    }
    const upperBound = 10 ** length;
    return crypto.randomInt(0, upperBound).toString().padStart(length, "0");
  }
}

export default new OtpService();
