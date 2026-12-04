
import { Router } from "express";

import {
  getAgentsWithCreditController,
  createCreditReleaseTokenController,
  getCreditReleaseTokenController,
  uploadCreditReleaseReceiptController,
  getReleasedCreditsController,
  getReleasedCreditLedgerController,
} from "./creditReleasing.controller";

import { authenticateToken } from "../auth/auth.middleware";

import {
  uploadCreditReleaseReceipt,
} from "../../middleware/uploadCreditReleased";

const router = Router();

// ADMIN CREDIT TABLE
router.get(
  "/credit-releasing",
  authenticateToken,
  getAgentsWithCreditController
);

router.get(
  "/agent-credit-releases/:releaseId/ledger",
  authenticateToken,
  getReleasedCreditLedgerController
);

// ADMIN CREATES QR TOKEN
router.post(
  "/release-token",
  authenticateToken,
  createCreditReleaseTokenController
);

// PUBLIC: GET QR RELEASE INFORMATION
router.get(
  "/release-token/:token",
  getCreditReleaseTokenController
);

// PUBLIC: UPLOAD RECEIPT
router.post(
  "/release-token/:token/receipt",
  uploadCreditReleaseReceipt.single("receipt"),
  uploadCreditReleaseReceiptController
);

router.get(
  "/agent-credit-releases",
  authenticateToken,
  getReleasedCreditsController
);

export default router;
