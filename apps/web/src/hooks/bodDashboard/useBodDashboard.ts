import { useQuery } from "@tanstack/react-query";

import type {
  BodDashboardFilters,
} from "@repo/shared";

import {
  getBodDashboardOverviewService,
  getCommissionPayoutsTrendService,
  getLoanCommissionTrendService,

  // NEW DASHBOARD SERVICES
  getBodDashboardFinancialOverviewService,
  getBodDashboardLocationPerformanceService,
  getBodDashboardRecruitmentOverviewService,

} from "@/services/bodDashboard/bodDashboard.service";

import {
  getBodDashboardFilterOptionsService,
} from "@/services/assembly/assembly.service";


// =====================================================
// VALIDATE DASHBOARD PERIOD
// =====================================================

const isValidDashboardPeriod = (
  params: BodDashboardFilters
): boolean => {

  if (params.period === "YEARLY") {

    return (
      Number.isInteger(params.year) &&
      Number(params.year) >= 2000 &&
      Number(params.year) <= 2100
    );
  }


  if (params.period === "CUSTOM") {

    return Boolean(
      params.startDate &&
      params.endDate &&
      params.startDate <= params.endDate
    );
  }


  return true;
};


// =====================================================
// BUILD DASHBOARD QUERY KEY
// =====================================================

const buildDashboardQueryKey = (
  section: string,
  params: BodDashboardFilters
) => {

  return [

    "bod-dashboard",

    section,

    params.period,

    params.company ?? "ALL",

    params.branch ?? "ALL",

    // SELECTED YEAR

    params.period === "YEARLY"
      ? params.year
      : null,

    // CUSTOM DATE RANGE

    params.period === "CUSTOM"
      ? params.startDate
      : null,

    params.period === "CUSTOM"
      ? params.endDate
      : null,

  ] as const;
};


// =====================================================
// BOD DASHBOARD OVERVIEW
// =====================================================

export function useBodDashboardOverview(
  params: BodDashboardFilters
) {

  return useQuery({

    queryKey:
      buildDashboardQueryKey(
        "overview",
        params
      ),

    queryFn: () =>
      getBodDashboardOverviewService(params),

    enabled:
      isValidDashboardPeriod(params),

    staleTime: 30_000,

    refetchOnWindowFocus: false,
  });
}


// =====================================================
// COMMISSION PAYOUTS TREND
// =====================================================

export const useCommissionPayoutsTrend = (
  year: number
) => {

  return useQuery({

    queryKey: [
      "bod-dashboard",
      "commission-payouts-trend",
      year,
    ],

    queryFn: () =>
      getCommissionPayoutsTrendService(year),

    staleTime: 60_000,
  });
};


// =====================================================
// LOAN DISBURSEMENTS VS COMMISSION TREND
// =====================================================

export const useLoanCommissionTrend = (
  year: number
) => {

  return useQuery({

    queryKey: [
      "bod-dashboard",
      "loan-commission-trend",
      year,
    ],

    queryFn: () =>
      getLoanCommissionTrendService(year),

    staleTime: 60_000,
  });
};


// =====================================================
// DASHBOARD FILTER OPTIONS
// =====================================================

export const useBodDashboardFilterOptions = () => {

  return useQuery({

    queryKey: [
      "bod-dashboard",
      "filter-options",
    ],

    queryFn:
      getBodDashboardFilterOptionsService,

    staleTime: 5 * 60 * 1000,

    refetchOnWindowFocus: false,
  });
};


// =====================================================
// COMMISSION FINANCIAL OVERVIEW
// =====================================================

export const useBodDashboardFinancialOverview = (
  params: BodDashboardFilters
) => {

  return useQuery({

    queryKey:
      buildDashboardQueryKey(
        "financial-overview",
        params
      ),

    queryFn: () =>
      getBodDashboardFinancialOverviewService(
        params
      ),

    enabled:
      isValidDashboardPeriod(params),

    staleTime: 30_000,

    refetchOnWindowFocus: false,
  });
};


// =====================================================
// COMPANY AND BRANCH PERFORMANCE
// =====================================================

export const useBodDashboardLocationPerformance = (
  params: BodDashboardFilters
) => {

  return useQuery({

    queryKey:
      buildDashboardQueryKey(
        "location-performance",
        params
      ),

    queryFn: () =>
      getBodDashboardLocationPerformanceService(
        params
      ),

    enabled:
      isValidDashboardPeriod(params),

    staleTime: 30_000,

    refetchOnWindowFocus: false,
  });
};


// =====================================================
// AGENT RECRUITMENT AND GROWTH
// =====================================================

export const useBodDashboardRecruitmentOverview = (
  params: BodDashboardFilters
) => {

  return useQuery({

    queryKey:
      buildDashboardQueryKey(
        "recruitment-overview",
        params
      ),

    queryFn: () =>
      getBodDashboardRecruitmentOverviewService(
        params
      ),

    enabled:
      isValidDashboardPeriod(params),

    staleTime: 30_000,

    refetchOnWindowFocus: false,
  });
};