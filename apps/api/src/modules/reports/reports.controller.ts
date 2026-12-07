import { Request, Response, NextFunction } from "express";
import {
  getAgentCommissionDetailsPrintService,
  getAgentCommissionDetailsService,
    getAgentCommissionReportService,
    getAgentManagementService,
    getAgentsNearMaintenanceExpiryService,
  getCommissionPrintService,
  getCommissionReportService,
  getReportsAnalyticsService,
  getTopEarningAgentsService,
} from "./reports.service";
import { AgentManagementLevel, AgentManagementStatus } from "@repo/shared";


export const getReportsAnalyticsController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const month =
      typeof req.query.month === "string"
        ? req.query.month
        : undefined;
    const data = await getReportsAnalyticsService(month);

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getTopEarningAgentsController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const month =
      typeof req.query.month === "string"
        ? req.query.month
        : undefined;
    const data = await getTopEarningAgentsService({
      page: Number(req.query.page ?? 1),
      limit: Number(req.query.limit ?? 10),
      month: String(month)
    });

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getAgentsNearMaintenanceExpiryController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const month =
      typeof req.query.month === "string"
        ? req.query.month
        : undefined;
    const data =
      await getAgentsNearMaintenanceExpiryService({
        page: Number(req.query.page ?? 1),
        limit: Number(req.query.limit ?? 10),
        month: String(month)
      });

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};


// export const getAgentCommissionReportController = async (
//   req: Request,
//   res: Response,
//   next: NextFunction
// ) => {
//   try {
//     const reportType =
//       typeof req.query.reportType === "string"
//         ? req.query.reportType
//         : undefined;

//     const startPeriod =
//       typeof req.query.startPeriod === "string"
//         ? req.query.startPeriod
//         : undefined;

//     const endPeriod =
//       typeof req.query.endPeriod === "string"
//         ? req.query.endPeriod
//         : undefined;

    
//     const searchName =
//       typeof req.query.searchName === "string"
//         ? req.query.searchName.trim()
//         : undefined;

//     const page = Number(req.query.page ?? 1);
//     const limit = Number(req.query.limit ?? 10);

//     if (
//       reportType !== "AGENT" &&
//       reportType !== "BRANCH"
//     ) {
//       return res.status(400).json({
//         success: false,
//         message:
//           "Report type must be AGENT or BRANCH.",
//       });
//     }

//     if (!startPeriod || !endPeriod) {
//       return res.status(400).json({
//         success: false,
//         message:
//           "Start period and end period are required.",
//       });
//     }

//     if (
//       !Number.isInteger(page) ||
//       page < 1 ||
//       !Number.isInteger(limit) ||
//       limit < 1
//     ) {
//       return res.status(400).json({
//         success: false,
//         message:
//           "Page and limit must be positive integers.",
//       });
//     }

//     const data =
//       await getAgentCommissionReportService({
//         reportType,
//         startPeriod,
//         endPeriod,
//         searchName:
//             searchName || undefined,
//         page,
//         limit,
//       });

//     return res.status(200).json({
//       success: true,
//       data,
//     });
//   } catch (error) {
//     next(error);
//   }
// };

export const getCommissionReportController =
  async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const reportType =
        typeof req.query.reportType === "string"
          ? req.query.reportType
          : undefined;

      const startPeriod =
        typeof req.query.startPeriod === "string"
          ? req.query.startPeriod
          : undefined;

      const endPeriod =
        typeof req.query.endPeriod === "string"
          ? req.query.endPeriod
          : undefined;

      const searchName =
        typeof req.query.searchName === "string"
          ? req.query.searchName.trim()
          : undefined;

      const page = Number(
        req.query.page ?? 1
      );

      const limit = Number(
        req.query.limit ?? 10
      );

      if (
        reportType !== "AGENT" &&
        reportType !== "BRANCH"
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Report type must be AGENT or BRANCH.",
        });
      }

      if (!startPeriod || !endPeriod) {
        return res.status(400).json({
          success: false,
          message:
            "Start period and end period are required.",
        });
      }

      if (startPeriod > endPeriod) {
        return res.status(400).json({
          success: false,
          message:
            "Start period cannot be later than end period.",
        });
      }

      if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Page and limit must be positive integers.",
        });
      }

      const data =
        await getCommissionReportService({
          reportType,
          startPeriod,
          endPeriod,
          searchName:
            searchName || undefined,
          page,
          limit,
        });

      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  };

export const getAgentCommissionDetailsController =
  async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const agentId = req.params.agentId;

      const detailType =
        typeof req.query.detailType === "string"
          ? req.query.detailType
          : undefined;

      const startPeriod =
        typeof req.query.startPeriod === "string"
          ? req.query.startPeriod
          : undefined;

      const endPeriod =
        typeof req.query.endPeriod === "string"
          ? req.query.endPeriod
          : undefined;

      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 5);

      if (
        detailType !== "DIRECT" &&
        detailType !== "OVERRIDE_L2" &&
        detailType !== "OVERRIDE_L3"
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid commission detail type.",
        });
      }

      if (!startPeriod || !endPeriod) {
        return res.status(400).json({
          success: false,
          message:
            "Start and end periods are required.",
        });
      }

      if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Page and limit must be positive integers.",
        });
      }

      const data =
        await getAgentCommissionDetailsService({
          agentId,
          detailType,
          startPeriod,
          endPeriod,
          page,
          limit,
        });

      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  };




  export const getCommissionPrintController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const reportType =
      typeof req.query.reportType === "string"
        ? req.query.reportType
        : undefined;

    const startPeriod =
      typeof req.query.startPeriod === "string"
        ? req.query.startPeriod
        : undefined;

    const endPeriod =
      typeof req.query.endPeriod === "string"
        ? req.query.endPeriod
        : undefined;

    const searchName =
      typeof req.query.searchName === "string"
        ? req.query.searchName.trim()
        : undefined;

    if (
      reportType !== "AGENT" &&
      reportType !== "BRANCH"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Report type must be AGENT or BRANCH.",
      });
    }

    if (!startPeriod || !endPeriod) {
      return res.status(400).json({
        success: false,
        message:
          "Start period and end period are required.",
      });
    }

    if (startPeriod > endPeriod) {
      return res.status(400).json({
        success: false,
        message:
          "Start period cannot be later than end period.",
      });
    }

    const data = await getCommissionPrintService({
      reportType,
      startPeriod,
      endPeriod,
      searchName:
        searchName || undefined,
    });

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};





export const getAgentCommissionDetailsPrintController =
  async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const agentId =
        req.params.agentId;

      const detailType =
        typeof req.query.detailType ===
        "string"
          ? req.query.detailType
          : undefined;

      const startPeriod =
        typeof req.query.startPeriod ===
        "string"
          ? req.query.startPeriod
          : undefined;

      const endPeriod =
        typeof req.query.endPeriod ===
        "string"
          ? req.query.endPeriod
          : undefined;

      if (
        detailType !== "DIRECT" &&
        detailType !== "OVERRIDE_L2" &&
        detailType !== "OVERRIDE_L3"
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid commission detail type.",
        });
      }

      if (!startPeriod || !endPeriod) {
        return res.status(400).json({
          success: false,
          message:
            "Start and end periods are required.",
        });
      }

      const data =
        await getAgentCommissionDetailsPrintService({
          agentId,
          detailType,
          startPeriod,
          endPeriod,
        });

      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  };

// =====================================================
// AGENT MANAGEMENT
// =====================================================

export const getAgentManagementController =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      // ===============================================
      // PAGINATION
      // ===============================================

      const page =
        Number(req.query.page ?? 1);

      const pageSize =
        Number(req.query.pageSize ?? 10);

      if (
        !Number.isSafeInteger(page) ||
        page < 1 ||
        !Number.isSafeInteger(pageSize) ||
        pageSize < 1
      ) {
        return res.status(400).json({
          message: "Invalid pagination parameters.",
        });
      }

      // ===============================================
      // MONTH AND YEAR
      // ===============================================

      const month =
        req.query.month !== undefined
          ? Number(req.query.month)
          : undefined;

      const year =
        req.query.year !== undefined
          ? Number(req.query.year)
          : undefined;

      // ===============================================
      // VALIDATE MONTH
      // ===============================================

      if (
        month !== undefined &&
        (
          !Number.isInteger(month) ||
          month < 1 ||
          month > 12
        )
      ) {
        return res.status(400).json({
          message: "Month must be between 1 and 12.",
        });
      }

      // ===============================================
      // VALIDATE YEAR
      // ===============================================

      if (
        year !== undefined &&
        (
          !Number.isInteger(year) ||
          year < 2000 ||
          year > 2100
        )
      ) {
        return res.status(400).json({
          message: "Invalid selected year.",
        });
      }

      // ===============================================
      // AGENT LEVEL
      // ===============================================

      const level = String(
        req.query.level ?? "ALL"
      ).toUpperCase() as AgentManagementLevel;

      const allowedLevels: AgentManagementLevel[] = [
        "ALL",
        "L1",
        "L2",
        "L3",
      ];

      if (!allowedLevels.includes(level)) {
        return res.status(400).json({
          message: "Invalid agent level.",
        });
      }

      // ===============================================
      // AGENT STATUS
      // ===============================================

      const status = String(
        req.query.status ?? "ALL"
      ).toUpperCase() as AgentManagementStatus;

      const allowedStatuses: AgentManagementStatus[] = [
        "ALL",
        "ACTIVE",
        "EXPIRED",
        "SUSPENDED",
        "DROPPED",
        "REMOVE",
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          message: "Invalid agent status.",
        });
      }

      // ===============================================
      // BRANCH FILTER
      // ===============================================

      const rawBranch = req.query.branch;

      if (
        rawBranch !== undefined &&
        typeof rawBranch !== "string"
      ) {
        return res.status(400).json({
          message: "Invalid branch parameter.",
        });
      }

      const branch =
        rawBranch?.trim() || "ALL";

      // ===============================================
      // DEBUG REQUEST PARAMETERS
      // ===============================================

      console.log(
        "[Agent Management Controller]",
        {
          page,
          pageSize,
          month,
          year,
          level,
          status,
          branch,
        }
      );

      // ===============================================
      // RETRIEVE AGENTS
      // ===============================================

      const result =
        await getAgentManagementService({
          page,

          pageSize,

          month,

          year,

          level,

          status,

          branch,
        });

      return res.status(200).json(result);

    } catch (error) {

      console.error(
        "GET AGENT MANAGEMENT ERROR:",
        error
      );

      return res.status(500).json({
        message:
          error instanceof Error
            ? error.message
            : "Unable to load agents.",
      });
    }
  };