export type DashboardPeriod =
  | "DAILY"
  | "WEEKLY"
  | "MONTHLY"
  | "ANNUAL"
  | "YEARLY"
  | "CUSTOM";


export interface BodDashboardFilters {
  period: DashboardPeriod;

  company?: string;
  branch?: string;

  year?: number;

  startDate?: string;
  endDate?: string;
}

export interface DashboardMetric {
  value: number;
  previousValue?: number;
  percentageChange?: number;
  trend: number[];
}

export interface ActiveAgentMetric {
  value: number;
  percentageOfTotal: number;
}

export interface LoanDashboardMetric
  extends DashboardMetric {
  totalLoanAmount: number;
}

export interface BodDashboardOverviewResponse {
  totalAgents: DashboardMetric;

  activeAgents: ActiveAgentMetric;

  loansDisbursed: LoanDashboardMetric;

  commissionsPaid: DashboardMetric;

  range: {
    start: string;
    end: string;
  };
}


export interface DashboardDistributionItem {
  name: string;
  value: number;
}

export interface AgentLevelDistributionItem {
  level: string;
  value: number;
}

export interface BodDashboardOverviewResponse {
  totalAgents: DashboardMetric;

  activeAgents: ActiveAgentMetric;

  loansDisbursed: LoanDashboardMetric;

  commissionsPaid: DashboardMetric;

  agentStatusDistribution: DashboardDistributionItem[];

  agentLevelDistribution: AgentLevelDistributionItem[];

  range: {
    start: string;
    end: string;
  };
}

export interface TopPerformingAgent {
  rank: number;

  agentId: string;

  agentCode: string;

  agentName: string;

  level: string;

  status: string;

  loans: number;

  totalCommission: number;

  streak: number;
}

export interface BodDashboardOverviewResponse {
  totalAgents: DashboardMetric;

  activeAgents: ActiveAgentMetric;

  loansDisbursed: LoanDashboardMetric;

  commissionsPaid: DashboardMetric;

  agentStatusDistribution: DashboardDistributionItem[];

  agentLevelDistribution: AgentLevelDistributionItem[];

  topPerformingAgents: TopPerformingAgent[];

  range: {
    start: string;
    end: string;
  };
}

export type AgentManagementStatus =
  | "ALL"
  | "ACTIVE"
  | "EXPIRED"
  | "SUSPENDED"
  | "DROPPED"
  | "REMOVE";

export type AgentManagementLevel =
  | "ALL"
  | "L1"
  | "L2"
  | "L3";

export interface AgentManagementParams {
  page?: number;
  pageSize?: number;

  period?: DashboardPeriod;

  company?: string;
  branch?: string;

  level?: AgentManagementLevel;
  status?: AgentManagementStatus;

  month?: number;
  year?: number;

  startDate?: string;
  endDate?: string;
}


export interface AgentManagementRow {
  id: string;
  agentCode: string;
  name: string;
  level: string;

  upline: {
    id: string;
    name: string;
    agentCode: string;
  } | null;

  branch: {
    branchCode: string;
    branchName: string;
  } | null;

  status: string;

  sales: number;
  commission: number;
}

export interface AgentManagementResponse {
  data: AgentManagementRow[];

  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}


export interface DashboardCompanyOption {
  companyCode: string;
  companyName: string | null;
}

export interface DashboardBranchOption {
  branchCode: string;
  companyName: string | null;
  companyId: string | null;
}

export interface BodDashboardFilterOptionsResponse {
  companies: DashboardCompanyOption[];
  branches: DashboardBranchOption[];
}



// =====================================================
// COMMISSION FINANCIAL OVERVIEW
// =====================================================

export interface DashboardCommissionBreakdown {
  directCommission: number;

  downlineCommission: number;

  directPercentage: number;

  downlinePercentage: number;
}


export interface DashboardWithdrawalSummary {
  pendingCount: number;

  pendingAmount: number;

  completedCount: number;

  completedAmount: number;
}


export interface BodDashboardFinancialOverviewResponse {
  totalCommissionEarned: number;

  totalCommissionPaid: number;

  totalUnpaidCommission: number;

  totalCreditReleased: number;

  commissionBreakdown: DashboardCommissionBreakdown;

  withdrawals: DashboardWithdrawalSummary;

  range: {
    start: string;

    end: string;
  };
}


// =====================================================
// COMPANY AND BRANCH PERFORMANCE
// =====================================================

export type DashboardPerformanceGroup =
  | "COMPANY"
  | "BRANCH"
  | "AGENT";


export interface DashboardLocationPerformanceItem {
  rank: number;

  id: string;

  code: string;

  name: string;

  totalAgents: number;

  productiveAgents: number;

  totalLoans: number;

  totalLoanAmount: number;

  totalCommission: number;

  averageLoanAmount: number;
}


export interface DashboardLocationPerformanceSummary {
  totalGroups: number;

  totalAgents: number;

  productiveAgents: number;

  totalLoans: number;

  totalLoanAmount: number;

  totalCommission: number;
}


export interface BodDashboardLocationPerformanceResponse {
  groupBy: DashboardPerformanceGroup;

  summary: DashboardLocationPerformanceSummary;

  rankings: DashboardLocationPerformanceItem[];

  range: {
    start: string;

    end: string;
  };
}



// =====================================================
// AGENT RECRUITMENT AND GROWTH
// =====================================================

export interface DashboardRecruitmentSummary {
  totalRegistrations: number;

  totalApproved: number;

  totalPending: number;

  totalRejected: number;

  automaticallyApproved: number;

  manuallyApproved: number;

  approvalRate: number;
}


// =====================================================
// RECRUITMENT LIMITS
// =====================================================

export interface DashboardRecruitmentLimits {
  l1BranchLimitReached: number;

  l2DownlineLimitReached: number;

  l3DownlineLimitReached: number;
}


// =====================================================
// RECRUITMENT TREND
// =====================================================

export interface DashboardRecruitmentTrendItem {
  label: string;

  startDate: string;

  endDate: string;

  registrations: number;

  approved: number;

  rejected: number;
}


// =====================================================
// RECRUITMENT BY AGENT LEVEL
// =====================================================

export interface DashboardRecruitmentLevelItem {
  level: "L1" | "L2" | "L3";

  registrations: number;

  approved: number;

  pending: number;

  rejected: number;
}


// =====================================================
// RECRUITMENT BY BRANCH
// =====================================================

export interface DashboardRecruitmentBranchItem {
  branchCode: string;

  branchName: string;

  registrations: number;

  approved: number;

  pending: number;

  rejected: number;
}


// =====================================================
// RECRUITMENT OVERVIEW RESPONSE
// =====================================================

export interface BodDashboardRecruitmentOverviewResponse {
  summary: DashboardRecruitmentSummary;

  limits: DashboardRecruitmentLimits;

  trend: DashboardRecruitmentTrendItem[];

  levelDistribution: DashboardRecruitmentLevelItem[];

  branchDistribution: DashboardRecruitmentBranchItem[];

  range: {
    start: string;

    end: string;
  };
}

