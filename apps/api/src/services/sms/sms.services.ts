// import axios from "axios";

// export const sendSmsToGateway = async (
//   number: string,
//   message: string
// ) => {
//   const url = process.env.SMS_GATEWAY_URL as string;

//   try {
//     const response = await axios.post(url, {
//       number,
//       message,
//     });
//     return response.data;
//   } catch (error: any) {
//     console.error("SMS Gateway URL:", url);
//     console.error("SMS Gateway Error:", error.response?.data || error.message);
//     throw error;
//   }
// };


import axios from "axios";
import { randomUUID } from "node:crypto";

// =====================================================
// NORMALIZE PHILIPPINE MOBILE NUMBER
// =====================================================

const normalizePhoneNumber = (number: string): string => {
  const cleaned = number.trim().replace(/[\s()-]/g, "");

  // 09123456789 -> +639123456789
  if (/^09\d{9}$/.test(cleaned)) {
    return `+63${cleaned.slice(1)}`;
  }

  // 639123456789 -> +639123456789
  if (/^639\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }

  // 9123456789 -> +639123456789
  if (/^9\d{9}$/.test(cleaned)) {
    return `+63${cleaned}`;
  }

  // Already in international format
  if (/^\+[1-9]\d{7,14}$/.test(cleaned)) {
    return cleaned;
  }

  throw new Error("Invalid mobile number format.");
};

// =====================================================
// SEND SMS TO GATEWAY
// =====================================================

export const sendSmsToGateway = async (
  number: string,
  message: string,
  idempotencyKey: string = randomUUID()
) => {
  const url = process.env.SMS_GATEWAY_URL;
  const apiKey = process.env.SMS_GATEWAY_API_KEY;

  if (!url || !apiKey) {
    throw new Error(
      "SMS gateway configuration is missing."
    );
  }

  const phone = normalizePhoneNumber(number);

  if (!message.trim()) {
    throw new Error("SMS message cannot be empty.");
  }

  try {
    const response = await axios.post(
      url,
      {
        phone,
        message,
        idempotency_key: idempotencyKey,
      },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        timeout: 15000,
      }
    );

    return response.data;
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      console.error("SMS Gateway Error:", {
        status: error.response?.status,
        code: error.code,
        message: error.message,
        data: error.response?.data,
      });
    } else {
      console.error("SMS Gateway Error:", error);
    }

    throw error;
  }
};