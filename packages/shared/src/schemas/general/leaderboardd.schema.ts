import { z } from "zod";

export const LeaderboardFiltersSchema = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),

  year: z.coerce.number().int().min(2000).max(2100),

  branchId: z.string().trim().optional(),

  search: z.string().trim().optional(),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type LeaderboardFilters = z.infer<
  typeof LeaderboardFiltersSchema
>;

export interface LeaderboardAgent {
  rank: number;
  agentId: string;
  fullName: string;
  level: string;
  totalSales: number;
}

export interface LeaderboardSummary {
  totalSales: number;
  totalAgents: number;
  highestSales: number;
}

export interface LeaderboardBranch {
  branchCode: string;
  companyName: string | null;
  companyId: string | null;
  location: string | null;
}

export interface LeaderboardResponse {
  summary: LeaderboardSummary;

  agents: LeaderboardAgent[];

  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}


export interface LeaderboardAccess {
  isBranchAccount: boolean;
  branchId: string | null;
}

export interface LeaderboardBranchesResponse {
  branches: LeaderboardBranch[];
  access: LeaderboardAccess;
}