import type {
  Request,
  Response,
} from "express";

import {
  LeaderboardFiltersSchema,
} from "@repo/shared";

import {
  getLeaderboard,
  getLeaderboardBranches,
} from "./leaderboard.service";

export const getLeaderboardController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    const parsed =
      LeaderboardFiltersSchema.safeParse(
        req.query
      );

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid leaderboard filters.",
        errors: parsed.error.flatten(),
      });
    }

    const result = await getLeaderboard(
      parsed.data,
      userId
    );

    return res.status(200).json({
      success: true,
      message: "Leaderboard retrieved successfully.",
      data: result,
    });
  } catch (error) {
    console.error(
      "GET LEADERBOARD ERROR:",
      error
    );

    if (error instanceof Error) {
      if (error.message === "USER_NOT_FOUND") {
        return res.status(401).json({
          success: false,
          message: "User not found.",
        });
      }

      if (error.message === "BRANCH_NOT_ASSIGNED") {
        return res.status(403).json({
          success: false,
          message: "No branch assigned to this account.",
        });
      }
    }

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve leaderboard.",
    });
  }
};

export const getLeaderboardBranchesController =
  async (
    req: Request,
    res: Response
  ) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized.",
        });
      }

      const result =
        await getLeaderboardBranches(userId);

      return res.status(200).json({
        success: true,
        message: "Branches retrieved successfully.",
        data: result,
      });
    } catch (error) {
      console.error(
        "GET LEADERBOARD BRANCHES ERROR:",
        error
      );

      if (error instanceof Error) {
        if (error.message === "USER_NOT_FOUND") {
          return res.status(401).json({
            success: false,
            message: "User not found.",
          });
        }

        if (error.message === "BRANCH_NOT_ASSIGNED") {
          return res.status(403).json({
            success: false,
            message: "No branch assigned to this account.",
          });
        }
      }

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve branches.",
      });
    }
  };