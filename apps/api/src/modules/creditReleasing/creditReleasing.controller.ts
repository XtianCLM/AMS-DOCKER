import type { Request, Response, NextFunction } from "express";
import { createCreditReleaseTokenService, getAgentsWithCreditService, getCreditReleaseTokenService, getReleasedCreditsService, uploadCreditReleaseReceiptService } from "./creditReleasing.service";


export async function getAgentsWithCreditController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const agents = await getAgentsWithCreditService();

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
    const processedById = req.user?.id;

    if (!processedById) {
      return res.status(401).json({
        success: false,
        message: "Unauthenticated",
      });
    }

    const { agentId, releasedCredit } = req.body;

    if (
      typeof agentId !== "string" ||
      !agentId.trim() ||
      !Number.isSafeInteger(releasedCredit) ||
      releasedCredit <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid agent or release amount",
      });
    }

    const result = await createCreditReleaseTokenService(
      agentId,
      releasedCredit,
      Number(processedById)
    );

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