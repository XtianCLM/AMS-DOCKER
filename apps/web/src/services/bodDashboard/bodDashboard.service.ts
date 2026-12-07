import type { CommissionPayoutData } from "@/app/(AMS)/BodDashboard/components/CommissionPayoutTrend";

import type { LoanCommissionChartData } from "@/app/(AMS)/BodDashboard/components/LoanDisbursementCommissionChart";

import api from "@/lib/axios";

import type {
  BodDashboardFilters,
  BodDashboardOverviewResponse,
  BodDashboardFinancialOverviewResponse,
  BodDashboardLocationPerformanceResponse,
  BodDashboardRecruitmentOverviewResponse,
} from "@repo/shared";


// =====================================================
// BUILD DASHBOARD QUERY PARAMETERS
// =====================================================

const buildDashboardQueryParams = (
  params: BodDashboardFilters
) => {

  return {

    period: params.period,

    company: params.company ?? "ALL",

    branch: params.branch ?? "ALL",

    // SELECTED YEAR

    year:
      params.period === "YEARLY"
        ? params.year
        : undefined,

    // CUSTOM DATE RANGE

    startDate:
      params.period === "CUSTOM"
        ? params.startDate
        : undefined,

    endDate:
      params.period === "CUSTOM"
        ? params.endDate
        : undefined,
  };
};


// =====================================================
// BOD DASHBOARD OVERVIEW
// =====================================================

export const getBodDashboardOverviewService =
  async (
    params: BodDashboardFilters
  ): Promise<BodDashboardOverviewResponse> => {

    const response =
      await api.get<BodDashboardOverviewResponse>(
        "/bod-dashboard/overview",
        {
          params:
            buildDashboardQueryParams(params),
        }
      );

    return response.data;
  };


// =====================================================
// COMMISSION PAYOUTS TREND
// =====================================================

export const getCommissionPayoutsTrendService =
  async (
    year: number
  ): Promise<CommissionPayoutData[]> => {

    const response =
      await api.get<CommissionPayoutData[]>(
        "/bod-dashboard/commission-payouts-trend",
        {
          params: { year },
        }
      );

    return response.data;
  };


// =====================================================
// LOAN DISBURSEMENTS VS COMMISSION TREND
// =====================================================

export const getLoanCommissionTrendService =
  async (
    year: number
  ): Promise<LoanCommissionChartData[]> => {

    const response =
      await api.get<LoanCommissionChartData[]>(
        "/bod-dashboard/loan-commission-trend",
        {
          params: { year },
        }
      );

    return response.data;
  };


// =====================================================
// COMMISSION FINANCIAL OVERVIEW
// =====================================================

export const getBodDashboardFinancialOverviewService =
  async (
    params: BodDashboardFilters
  ): Promise<BodDashboardFinancialOverviewResponse> => {

    const response =
      await api.get<BodDashboardFinancialOverviewResponse>(
        "/bod-dashboard/financial-overview",
        {
          params:
            buildDashboardQueryParams(params),
        }
      );

    return response.data;
  };


// =====================================================
// COMPANY AND BRANCH PERFORMANCE
// =====================================================

export const getBodDashboardLocationPerformanceService =
  async (
    params: BodDashboardFilters
  ): Promise<BodDashboardLocationPerformanceResponse> => {

    const response =
      await api.get<BodDashboardLocationPerformanceResponse>(
        "/bod-dashboard/location-performance",
        {
          params:
            buildDashboardQueryParams(params),
        }
      );

    return response.data;
  };


// =====================================================
// AGENT RECRUITMENT AND GROWTH
// =====================================================

export const getBodDashboardRecruitmentOverviewService =
  async (
    params: BodDashboardFilters
  ): Promise<BodDashboardRecruitmentOverviewResponse> => {

    const response =
      await api.get<BodDashboardRecruitmentOverviewResponse>(
        "/bod-dashboard/recruitment-overview",
        {
          params:
            buildDashboardQueryParams(params),
        }
      );

    return response.data;
  };