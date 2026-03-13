// backend/src/services/otp.service.ts
import crypto from "crypto";

class OtpService {
  /**
   * Generate numeric OTP
   */
  generateOtp(length: number = 6): string {
    const min = 10 ** (length - 1);
    const max = 10 ** length - 1;

    return crypto.randomInt(min, max).toString();
  }
}

export default new OtpService();