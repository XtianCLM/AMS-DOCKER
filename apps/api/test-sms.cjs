require("dotenv").config();

const axios = require("axios");
const { randomUUID } = require("node:crypto");

async function testSms() {
  try {
    const response = await axios.post(
      process.env.SMS_GATEWAY_URL,
      {
        phone: "+639766252165",
        message: "Log in to the AMS website to view your credit points.",
        idempotency_key: randomUUID(),
      },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.SMS_GATEWAY_API_KEY}`,
        },
        timeout: 15000,
      }
    );

    console.log("HTTP Status:", response.status);
    console.log("Gateway Response:", response.data);
  } catch (error) {
    console.error("SMS Test Failed:", {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });
  }
}

testSms();