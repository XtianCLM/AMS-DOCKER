import {
  getAgentCommissionDetails,
  getAgentManagementService,
  getAgentsNearMaintenanceExpiry,
  getCommissionReport,
  getReportsAnalytics,
  getTopEarningAgents,
} from "@/services/reports/reports.service";
import { AgentCommissionReportParams, AgentManagementParams, CommissionDetailType } from "@repo/shared";
import { useQuery } from "@tanstack/react-query";

export const useReportsAnalytics = ({
  month,
}: {
  month?: string;
}) => {
  return useQuery({
    queryKey: ["reports-analytics", month],
    queryFn: () => getReportsAnalytics({ month }),
  });
};
export const useTopEarningAgents = ({
  page = 1,
  limit = 10,
  month,
}: {
  page?: number;
  limit?: number;
  month?: string;
}) => {
  return useQuery({
    queryKey: ["top-earning-agents", page, limit, month],
    queryFn: () =>
      getTopEarningAgents({
        page,
        limit,
        month,
      }),
  });
};

export const useAgentsNearMaintenanceExpiry = ({
  page = 1,
  limit = 10,
  month,
}: {
  page?: number;
  limit?: number;
  month?: string;
}) => {
  return useQuery({
    queryKey: [
      "agents-near-maintenance-expiry",
      page,
      limit,
      month,
    ],
    queryFn: () =>
      getAgentsNearMaintenanceExpiry({
        page,
        limit,
        month,
      }),
  });
};


export const useCommissionReport = (
  params: AgentCommissionReportParams
) => {
  return useQuery({
    queryKey: [
      "commission-report",
      params.reportType,
      params.startPeriod,
      params.endPeriod,
      params.searchName,
      params.page,
      params.limit,
    ],

    queryFn: () =>
      getCommissionReport(params),

    enabled: Boolean(
      params.reportType &&
        params.startPeriod &&
        params.endPeriod &&
        params.startPeriod <=
          params.endPeriod
    ),

    placeholderData: (previousData) =>
      previousData,

    staleTime: 60_000,
  });
};

export const useAgentCommissionDetails = ({
  agentId,
  detailType,
  startPeriod,
  endPeriod,
  page = 1,
  limit = 5,
  enabled,
}: {
  agentId: string | null;
  detailType: CommissionDetailType | null;
  startPeriod: string;
  endPeriod: string;
  page?: number;
  limit?: number;
  enabled: boolean;
}) => {
  return useQuery({
    queryKey: [
      "agent-commission-details",
      agentId,
      detailType,
      startPeriod,
      endPeriod,
      page,
      limit,
    ],

    queryFn: () => {
      if (!agentId || !detailType) {
        throw new Error(
          "Agent ID and detail type are required."
        );
      }

      return getAgentCommissionDetails({
        agentId,
        detailType,
        startPeriod,
        endPeriod,
        page,
        limit,
      });
    },

    enabled:
      enabled &&
      Boolean(
        agentId &&
          detailType &&
          startPeriod &&
          endPeriod
      ),

    placeholderData: (previousData) =>
      previousData,

    staleTime: 60_000,
  });
};


export function useAgentManagement(
  params: AgentManagementParams,

  options?: {
    enabled?: boolean;
  }
) {

  const period =
    params.period ?? "MONTHLY";

  // ===============================================
  // VALIDATE MONTH
  // ===============================================

  const isValidMonth =
    params.month === undefined ||
    (
      Number.isInteger(params.month) &&
      params.month >= 1 &&
      params.month <= 12
    );

  // ===============================================
  // VALIDATE YEAR
  // ===============================================

  const isValidYear =
    params.year === undefined ||
    (
      Number.isInteger(params.year) &&
      params.year >= 2000 &&
      params.year <= 2100
    );

  // ===============================================
  // EXISTING PERIOD VALIDATION
  // ===============================================

  const isValidPeriod =
    period === "YEARLY"
      ? Number.isInteger(params.year) &&
        Number(params.year) >= 2000 &&
        Number(params.year) <= 2100

      : period === "CUSTOM"
        ? Boolean(
            params.startDate &&
            params.endDate &&
            params.startDate <= params.endDate
          )

        : true;

  return useQuery({

    queryKey: [
      "bod-dashboard",
      "agent-management",

      params.page,

      params.pageSize ?? 10,

      period,

      params.company ?? "ALL",

      params.branch ?? "ALL",

      params.level ?? "ALL",

      params.status ?? "ALL",

      // Monthly filter
      params.month ?? null,

      params.year ?? null,

      period === "CUSTOM"
        ? params.startDate
        : null,

      period === "CUSTOM"
        ? params.endDate
        : null,
    ],

    queryFn: () =>
      getAgentManagementService(params),

    enabled:
      (options?.enabled ?? true) &&
      isValidPeriod &&
      isValidMonth &&
      isValidYear,

    placeholderData: (previousData) =>
      previousData,

    staleTime: 30 * 1000,

    refetchOnWindowFocus: false,
  });
}