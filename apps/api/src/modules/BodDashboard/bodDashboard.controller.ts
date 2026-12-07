import type {
  Request,
  Response,
} from "express";

import type {
  DashboardPeriod,
  BodDashboardFilters,
  AgentManagementLevel,
  AgentManagementStatus,
} from "@repo/shared";

import {
  getBodDashboardOverview,
  getAgentManagementService,
  getCommissionPayoutsTrend,
  getLoanCommissionTrend,
  getBodDashboardFilterOptions,
  getBodDashboardFinancialOverview,
  getBodDashboardLocationPerformance,
  getBodDashboardRecruitmentOverview,
} from "./bodDashboard.service";


// =====================================================
// ALLOWED DASHBOARD PERIODS
// =====================================================

const allowedPeriods: DashboardPeriod[] = [
  "DAILY",
  "WEEKLY",
  "MONTHLY",
  "ANNUAL",
  "YEARLY",
  "CUSTOM",
];


// =====================================================
// QUERY VALIDATION ERROR
// =====================================================

class DashboardValidationError extends Error {
  constructor(message: string) {
    super(message);

    this.name = "DashboardValidationError";
  }
}


// =====================================================
// VALIDATE CALENDAR DATE
// =====================================================

const isValidDate = (
  value: string
): boolean => {

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] =
    value.split("-").map(Number);

  if (year < 2000 || year > 2100) {
    return false;
  }

  const date = new Date(
    Date.UTC(year, month - 1, day)
  );

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};


// =====================================================
// PARSE DASHBOARD FILTERS
// =====================================================

const parseDashboardFilters = (
  query: Request["query"]
): BodDashboardFilters => {

  // ===================================================
  // PERIOD
  // ===================================================

  const rawPeriod = String(
    query.period ?? "MONTHLY"
  ).toUpperCase();

  if (
    !allowedPeriods.includes(
      rawPeriod as DashboardPeriod
    )
  ) {
    throw new DashboardValidationError(
      "Invalid dashboard period."
    );
  }

  const period =
    rawPeriod as DashboardPeriod;


  // ===================================================
  // COMPANY AND BRANCH
  // ===================================================

  const company =
    String(query.company ?? "ALL").trim() ||
    "ALL";

  const branch =
    String(query.branch ?? "ALL").trim() ||
    "ALL";


  // ===================================================
  // BASE FILTERS
  // ===================================================

  const filters: BodDashboardFilters = {
    period,
    company,
    branch,
  };


  // ===================================================
  // SELECTED YEAR
  // ===================================================

  if (period === "YEARLY") {

    if (
      typeof query.year !== "string" ||
      !/^\d{4}$/.test(query.year)
    ) {
      throw new DashboardValidationError(
        "A valid year is required."
      );
    }

    const year = Number(query.year);

    if (
      !Number.isInteger(year) ||
      year < 2000 ||
      year > 2100
    ) {
      throw new DashboardValidationError(
        "Year must be between 2000 and 2100."
      );
    }

    filters.year = year;
  }


  // ===================================================
  // CUSTOM DATE RANGE
  // ===================================================

  if (period === "CUSTOM") {

    if (
      typeof query.startDate !== "string" ||
      typeof query.endDate !== "string"
    ) {
      throw new DashboardValidationError(
        "Start date and end date are required."
      );
    }

    const startDate = query.startDate.trim();

    const endDate = query.endDate.trim();


    // Validate date format and calendar date.

    if (
      !isValidDate(startDate) ||
      !isValidDate(endDate)
    ) {
      throw new DashboardValidationError(
        "Invalid date. Expected YYYY-MM-DD."
      );
    }


    // Start date must not exceed end date.

    if (startDate > endDate) {
      throw new DashboardValidationError(
        "Start date cannot be later than end date."
      );
    }

    filters.startDate = startDate;

    filters.endDate = endDate;
  }

  return filters;
};


// =====================================================
// BOD DASHBOARD OVERVIEW
// =====================================================

export const getBodDashboardOverviewController =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const filters =
        parseDashboardFilters(req.query);

      const result =
        await getBodDashboardOverview(
          filters
        );

      return res.status(200).json(result);

    } catch (error) {

      if (
        error instanceof DashboardValidationError
      ) {
        return res.status(400).json({
          message: error.message,
        });
      }

      console.error(
        "GET BOD DASHBOARD ERROR:",
        error
      );

      return res.status(500).json({
        message:
          error instanceof Error
            ? error.message
            : "Failed to retrieve dashboard.",
      });
    }
  };



// =====================================================
// COMMISSION PAYOUTS TREND
// =====================================================

export const getCommissionPayoutsTrendController =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const year = Number(
        req.query.year ??
        new Date().getFullYear()
      );

      if (
        !Number.isInteger(year) ||
        year < 2000 ||
        year > 2100
      ) {
        return res.status(400).json({
          message: "Invalid year.",
        });
      }

      const data =
        await getCommissionPayoutsTrend(year);

      return res.status(200).json(data);

    } catch (error) {

      console.error(
        "Commission trend error:",
        error
      );

      return res.status(500).json({
        message:
          "Failed to retrieve commission trend.",
      });
    }
  };


// =====================================================
// LOAN DISBURSEMENTS VS COMMISSION TREND
// =====================================================

export const getLoanCommissionTrendController =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const year = Number(
        req.query.year ??
        new Date().getFullYear()
      );

      if (
        !Number.isInteger(year) ||
        year < 2000 ||
        year > 2100
      ) {
        return res.status(400).json({
          message: "Invalid year.",
        });
      }

      const data =
        await getLoanCommissionTrend(year);

      return res.status(200).json(data);

    } catch (error) {

      console.error(
        "Loan commission trend error:",
        error
      );

      return res.status(500).json({
        message: "Failed to load chart.",
      });
    }
  };


// =====================================================
// DASHBOARD FILTER OPTIONS
// =====================================================

export const getBodDashboardFilterOptionsController =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const result =
        await getBodDashboardFilterOptions();

      return res.status(200).json(result);

    } catch (error) {

      console.error(
        "GET DASHBOARD FILTER OPTIONS ERROR:",
        error
      );

      return res.status(500).json({
        message:
          "Failed to retrieve dashboard filter options.",
      });
    }
  };




// =====================================================
// BOD DASHBOARD - COMMISSION FINANCIAL OVERVIEW
// =====================================================

export const getBodDashboardFinancialOverviewController =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      // ===============================================
      // PARSE AND VALIDATE DASHBOARD FILTERS
      // ===============================================

      const filters =
        parseDashboardFilters(req.query);


      // ===============================================
      // RETRIEVE FINANCIAL OVERVIEW
      // ===============================================

      const result =
        await getBodDashboardFinancialOverview(
          filters
        );


      // ===============================================
      // RESPONSE
      // ===============================================

      return res.status(200).json(result);

    } catch (error) {

      if (
        error instanceof DashboardValidationError
      ) {

        return res.status(400).json({
          message: error.message,
        });
      }


      console.error(
        "GET BOD DASHBOARD FINANCIAL OVERVIEW ERROR:",
        error
      );


      return res.status(500).json({
        message:
          "Failed to retrieve commission financial overview.",
      });
    }
  };


// =====================================================
// BOD DASHBOARD - LOCATION PERFORMANCE
// =====================================================

export const getBodDashboardLocationPerformanceController =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      // ===============================================
      // PARSE AND VALIDATE DASHBOARD FILTERS
      // ===============================================

      const filters =
        parseDashboardFilters(req.query);


      // ===============================================
      // RETRIEVE LOCATION PERFORMANCE
      // ===============================================

      const result =
        await getBodDashboardLocationPerformance(
          filters
        );


      // ===============================================
      // RESPONSE
      // ===============================================

      return res.status(200).json(result);

    } catch (error) {

      if (
        error instanceof DashboardValidationError
      ) {

        return res.status(400).json({
          message: error.message,
        });
      }


      console.error(
        "GET BOD DASHBOARD LOCATION PERFORMANCE ERROR:",
        error
      );


      return res.status(500).json({
        message:
          "Failed to retrieve location performance.",
      });
    }
  };


// =====================================================
// BOD DASHBOARD - AGENT RECRUITMENT OVERVIEW
// =====================================================

export const getBodDashboardRecruitmentOverviewController =
  async (
    req: Request,
    res: Response
  ) => {

    try {

      // ===============================================
      // PARSE AND VALIDATE DASHBOARD FILTERS
      // ===============================================

      const filters =
        parseDashboardFilters(req.query);


      // ===============================================
      // RETRIEVE RECRUITMENT OVERVIEW
      // ===============================================

      const result =
        await getBodDashboardRecruitmentOverview(
          filters
        );


      // ===============================================
      // RESPONSE
      // ===============================================

      return res.status(200).json(result);

    } catch (error) {

      if (
        error instanceof DashboardValidationError
      ) {

        return res.status(400).json({
          message: error.message,
        });
      }


      console.error(
        "GET BOD DASHBOARD RECRUITMENT OVERVIEW ERROR:",
        error
      );


      return res.status(500).json({
        message:
          "Failed to retrieve agent recruitment overview.",
      });
    }
  };