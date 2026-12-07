import { Router } from "express";

import type {
  Request,
  Response,
  NextFunction,
} from "express";



import {
  getAssemblyRecipientsController,
  declareAssemblyController,
} from "./assembly.controller";
import { authenticateToken } from "../auth/auth.middleware";
import prisma from "../../lib/prisma";

const router = Router();

// ==========================================
// ASSEMBLY AUTHORIZATION
// ==========================================

export async function authorizeAssembly(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    // ==========================================
    // FETCH ACTUAL USER ROLES
    // ==========================================

    const user = await prisma.user.findUnique({
      where: {
        id: Number(userId),
      },

      select: {
        id: true,

        roles: {
          select: {
            role: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found.",
      });
    }

    // ==========================================
    // FLATTEN ROLES
    // ==========================================

    const roles = user.roles.map(
      (item) => item.role.name
    );

    // ==========================================
    // CHECK AUTHORIZATION
    // ==========================================

    const isAuthorized = roles.some(
      (role) =>
        ["ADMIN", "OPERATIONS"].includes(role)
    );

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message:
          "You are not authorized to declare an assembly.",
      });
    }

    next();
  } catch (error) {
    next(error);
  }
}
// ==========================================
// GET RECIPIENT COUNT
// ==========================================

router.get(
  "/recipients",
  authenticateToken,
  authorizeAssembly,
  getAssemblyRecipientsController
);

// ==========================================
// SEND ASSEMBLY ANNOUNCEMENT
// ==========================================

router.post(
  "/declare",
  authenticateToken,
  authorizeAssembly,
  declareAssemblyController
);

export default router;