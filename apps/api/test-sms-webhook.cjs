require("dotenv").config();

const axios = require("axios");
const { createHmac, randomUUID } = require("node:crypto");

const webhookSecret = process.env.SMS_WEBHOOK_SECRET;

if (!webhookSecret) {
  throw new Error("SMS_WEBHOOK_SECRET is missing.");
}

const event = {
  event_id: randomUUID(),
  job_id: randomUUID(),
  status: "sent",
  error: null,
};

const payload = JSON.stringify(event);

const signature =
  "sha256=" +
  createHmac("sha256", webhookSecret)
    .update(payload)
    .digest("hex");

async function testWebhook() {
  try {
    const response = await axios.post(
      "http://localhost:5000/api/webhooks/sms",
      payload,
      {
        headers: {
          "Content-Type": "application/json",
          "X-Gateway-Signature": signature,
        },
        timeout: 10000,
      }
    );

    console.log("Webhook test successful!");
    console.log("HTTP Status:", response.status);
    console.log("Response:", response.data);
  } catch (error) {
    console.error("Webhook test failed:", {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });
  }
}

testWebhook();