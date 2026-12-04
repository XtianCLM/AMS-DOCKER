import type { Request, Response, NextFunction } from "express";
import { createCreditReleaseTokenService, getAgentsWithCreditService, getCreditReleaseTokenService, getReleasedCreditLedgerService, getReleasedCreditsService, uploadCreditReleaseReceiptService } from "./creditReleasing.service";
import { createCreditReleaseTokenSchema, getAgentsWithCreditSchema } from "@repo/shared";



export async function getAgentsWithCreditController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    // ==========================================
    // 1. VALIDATE DATE RANGE
    // ==========================================

    const parsed = getAgentsWithCreditSchema.safeParse(
      req.query
    );

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid date range.",
        errors: parsed.error.flatten(),
      });
    }

    // ==========================================
    // 2. FETCH AGENT CREDITS
    // ==========================================

    const agents = await getAgentsWithCreditService(
      parsed.data
    );

    // ==========================================
    // 3. RETURN RESPONSE
    // ==========================================

    return res.status(200).json({
      success: true,
      message: "Agent credits retrieved successfully",
      data: agents,
    });
  } catch (error) {
    next(error);
  }
}

export async function createCreditReleaseTokenController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    // ==========================================
    // 1. VALIDATE AUTHENTICATED USER
    // ==========================================

    const processedById = req.user?.id;

    if (!processedById) {
      return res.status(401).json({
        success: false,
        message: "Unauthenticated",
      });
    }

    // ==========================================
    // 2. VALIDATE REQUEST PAYLOAD
    // ==========================================

    const parsed =
      createCreditReleaseTokenSchema.safeParse(
        req.body
      );

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid credit release request.",
        errors: parsed.error.flatten(),
      });
    }

    // ==========================================
    // 3. GENERATE RELEASE TOKEN
    // ==========================================

    const result =
      await createCreditReleaseTokenService(
        parsed.data,
        Number(processedById)
      );

    // ==========================================
    // 4. RETURN RESPONSE
    // ==========================================

    return res.status(201).json({
      success: true,
      message: "Credit release QR generated",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getCreditReleaseTokenController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const token = req.params.token as string;

    const result = await getCreditReleaseTokenService(token);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
export async function uploadCreditReleaseReceiptController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const token = req.params.token as string;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Receipt image is required",
      });
    }

    // Store the public URL path, not the Windows filesystem path.
    const receiptImg = `/uploads/credit-releases/${req.file.filename}`;

    const release = await uploadCreditReleaseReceiptService(
      token,
      receiptImg
    );

    return res.status(201).json({
      success: true,
      message: "Credit released successfully",
      data: release,
    });
  } catch (error) {
    next(error);
  }
}


export async function getReleasedCreditsController(
  req: Request,
  res: Response
) {
  try {
    const result =
      await getReleasedCreditsService({
        page: req.query.page as string,
        pageSize: req.query.pageSize as string,
        search: req.query.search as string,
        startDate:
          req.query.startDate as string,
        endDate:
          req.query.endDate as string,
      });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to retrieve released credits.",
    });
  }
}


export async function getReleasedCreditLedgerController(
  req: Request,
  res: Response
) {
  try {
    const releaseId = req.params.releaseId;

    if (
      typeof releaseId !== "string" ||
      !releaseId.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Credit release ID is required.",
      });
    }

    const result =
      await getReleasedCreditLedgerService(
        releaseId
      );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Credit release not found."
    ) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    console.error(
      "Unable to retrieve credit release ledger:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve credit release ledger.",
    });
  }
}