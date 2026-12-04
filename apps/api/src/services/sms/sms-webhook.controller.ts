import type { Request, Response } from "express";

import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

// =====================================================
// SMS WEBHOOK CONTROLLER
// =====================================================

export const handleSmsWebhook = (
  req: Request,
  res: Response
) => {
  const webhookSecret =
    process.env.SMS_WEBHOOK_SECRET;

  // ===================================================
  // VALIDATE CONFIGURATION
  // ===================================================

  if (!webhookSecret) {
    console.error(
      "[SMS Webhook] Missing webhook secret."
    );

    return res.sendStatus(500);
  }

  // ===================================================
  // VALIDATE RAW REQUEST BODY
  // ===================================================

  if (!Buffer.isBuffer(req.body)) {
    return res.status(400).json({
      message: "Invalid webhook request body.",
    });
  }

  // ===================================================
  // VERIFY GATEWAY SIGNATURE
  // ===================================================

  const receivedSignature =
    req.get("X-Gateway-Signature") ?? "";

  const expectedSignature =
    "sha256=" +
    createHmac("sha256", webhookSecret)
      .update(req.body)
      .digest("hex");

  const receivedBuffer = Buffer.from(
    receivedSignature
  );

  const expectedBuffer = Buffer.from(
    expectedSignature
  );

  if (
    receivedBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(
      receivedBuffer,
      expectedBuffer
    )
  ) {
    console.warn(
      "[SMS Webhook] Invalid gateway signature."
    );

    return res.sendStatus(401);
  }

  // ===================================================
  // PROCESS WEBHOOK EVENT
  // ===================================================

  try {
    const event = JSON.parse(
      req.body.toString("utf8")
    );

    if (
      !event ||
      typeof event.event_id !== "string" ||
      typeof event.job_id !== "string" ||
      typeof event.status !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid SMS webhook event.",
      });
    }

    console.log("[SMS Webhook] Event received:", {
      eventId: event.event_id,
      jobId: event.job_id,
      status: event.status,
      error: event.error ?? null,
    });

    // Future implementation:
    // Save webhook event to database.
    // Deduplicate using event.event_id.
    // Update SMS notification status.

    return res.sendStatus(200);
  } catch (error: unknown) {
    console.error(
      "[SMS Webhook] Processing error:",
      error
    );

    return res.sendStatus(400);
  }
};