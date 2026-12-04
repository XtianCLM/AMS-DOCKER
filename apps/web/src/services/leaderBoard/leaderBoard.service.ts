import type {
  LeaderboardFilters,
  LeaderboardResponse,
  LeaderboardBranchesResponse,
} from "@repo/shared";

import api from "@/lib/axios";

export const getLeaderboard = async (
  filters: LeaderboardFilters
): Promise<LeaderboardResponse> => {
  const response = await api.get(
    "/leaderboard/main",
    {
      params: filters,
    }
  );

  return response.data.data;
};

export const getLeaderboardBranches =
  async (): Promise<LeaderboardBranchesResponse> => {
    const response = await api.get(
      "/leaderboard/branches"
    );

    return response.data.data;
  };