import { Router } from "express";

import {
  getBodDashboardFilterOptionsController,
  getBodDashboardOverviewController,
  getCommissionPayoutsTrendController,
  getLoanCommissionTrendController,

  // NEW DASHBOARD CONTROLLERS
  getBodDashboardFinancialOverviewController,
  getBodDashboardLocationPerformanceController,
  getBodDashboardRecruitmentOverviewController,
} from "./bodDashboard.controller";

const router = Router();


// =====================================================
// EXISTING DASHBOARD OVERVIEW
// =====================================================

router.get(
  "/overview",
  getBodDashboardOverviewController
);


// =====================================================
// COMMISSION PAYOUTS TREND
// =====================================================

router.get(
  "/commission-payouts-trend",
  getCommissionPayoutsTrendController
);


// =====================================================
// LOAN DISBURSEMENTS VS COMMISSION TREND
// =====================================================

router.get(
  "/loan-commission-trend",
  getLoanCommissionTrendController
);


// =====================================================
// DASHBOARD FILTER OPTIONS
// =====================================================

router.get(
  "/filter-options",
  getBodDashboardFilterOptionsController
);


// =====================================================
// COMMISSION FINANCIAL OVERVIEW
// =====================================================

router.get(
  "/financial-overview",
  getBodDashboardFinancialOverviewController
);


// =====================================================
// COMPANY AND BRANCH PERFORMANCE
// =====================================================

router.get(
  "/location-performance",
  getBodDashboardLocationPerformanceController
);


// =====================================================
// AGENT RECRUITMENT AND GROWTH
// =====================================================

router.get(
  "/recruitment-overview",
  getBodDashboardRecruitmentOverviewController
);


export default router;