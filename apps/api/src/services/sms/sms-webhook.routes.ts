import express, { Router } from "express";

import {
  handleSmsWebhook,
} from "./sms-webhook.controller";

const router = Router();

// =====================================================
// SMS GATEWAY WEBHOOK
// =====================================================

router.post(
  "/sms",
  express.raw({
    type: "application/json",
    limit: "100kb",
  }),
  handleSmsWebhook
);

export default router;