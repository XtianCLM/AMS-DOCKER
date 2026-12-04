import { Router } from "express";

import {
  getLeaderboardController,
  getLeaderboardBranchesController,
} from "./leaderboard.controller";
import { authenticateToken } from "../auth/auth.middleware";


const router = Router();

router.get(
  "/main",
      authenticateToken,
  getLeaderboardController
);

router.get(
  "/branches",
    authenticateToken,
  getLeaderboardBranchesController
);

export default router;