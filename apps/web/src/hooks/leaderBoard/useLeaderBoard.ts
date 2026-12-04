import {
  useQuery,
  keepPreviousData,
} from "@tanstack/react-query";

import type {
  LeaderboardFilters,
} from "@repo/shared";
import { getLeaderboard, getLeaderboardBranches } from "@/services/leaderBoard/leaderBoard.service";



export const useLeaderboard = (
  filters: LeaderboardFilters
) => {
  return useQuery({
    queryKey: [
      "agent-leaderboard",
      filters,
    ],

    queryFn: () =>
      getLeaderboard(filters),

    placeholderData: keepPreviousData,

    staleTime: 30 * 1000,
  });
};

export const useLeaderboardBranches = () => {
  return useQuery({
    queryKey: [
      "leaderboard-branches",
    ],

    queryFn: getLeaderboardBranches,

    staleTime: 5 * 60 * 1000,
  });
};