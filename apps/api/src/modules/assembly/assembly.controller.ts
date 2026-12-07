import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  assemblyRecipientFilterSchema,
  declareAssemblySchema,
} from "@repo/shared";

import {
  getAssemblyRecipientsService,
  declareAssemblyService,
} from "./assembly.service";

// ==========================================
// GET ASSEMBLY RECIPIENTS
// ==========================================

export async function getAssemblyRecipientsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const parsed =
      assemblyRecipientFilterSchema.safeParse({
        recipientScope: req.query.recipientScope,
        branchId: req.query.branchId,
      });

    if (!parsed.success) {
      return res.status(400).json({
        success: false,

        message:
          parsed.error.issues[0]?.message ??
          "Invalid recipient filters.",

        errors: parsed.error.flatten(),
      });
    }

    const result =
      await getAssemblyRecipientsService(
        parsed.data
      );

    return res.status(200).json({
      success: true,

      message:
        "Assembly recipients retrieved successfully.",

      data: result,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// DECLARE ASSEMBLY
// ==========================================

export async function declareAssemblyController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const parsed =
      declareAssemblySchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,

        message:
          parsed.error.issues[0]?.message ??
          "Invalid assembly details.",

        errors: parsed.error.flatten(),
      });
    }

    const result = await declareAssemblyService(
      parsed.data
    );

    return res.status(200).json({
      success: result.acceptedCount > 0,

      message:
        result.acceptedCount === 0
          ? "No SMS requests were accepted."
          : result.failedCount > 0
            ? "Assembly announcement partially submitted."
            : "Assembly announcement submitted successfully.",

      data: result,
    });
  } catch (error) {
    next(error);
  }
}