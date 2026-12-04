require("dotenv").config();

const axios = require("axios");

async function checkSmsStatus() {
  try {
    const jobId = process.argv[2]?.trim();

    if (!jobId) {
      throw new Error("SMS job ID is required.");
    }

    const url =
      `${process.env.SMS_GATEWAY_URL.replace(/\/+$/, "")}/${encodeURIComponent(jobId)}`;

    console.log("Job ID:", jobId);
    console.log("Request URL:", url);

    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${process.env.SMS_GATEWAY_API_KEY}`,
      },
      timeout: 15000,
    });

    console.log("HTTP Status:", response.status);
    console.log("SMS Status:", response.data);

  } catch (error) {
    console.error("Status Check Failed:", {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });
  }
}

checkSmsStatus();