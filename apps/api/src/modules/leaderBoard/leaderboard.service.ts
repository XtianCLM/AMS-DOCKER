import type {
  LeaderboardFilters,
  LeaderboardResponse,
  LeaderboardBranch,
  LeaderboardBranchesResponse,
} from "@repo/shared";
import prisma from "../../lib/prisma";


export const getLeaderboardAccess = async (
  userId: number
) => {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },

    select: {
      id: true,

      branchId: true,

      roles: {
        select: {
          role: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });

  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }

  const isBranchAccount = user.roles.some(
    (item) => item.role.name === "BRANCH_ACC"
  );

  if (isBranchAccount && !user.branchId) {
    throw new Error("BRANCH_NOT_ASSIGNED");
  }

  return {
    isBranchAccount,
    branchId: user.branchId,
  };
};

export const getLeaderboard = async (
  filters: LeaderboardFilters,
  userId: number
): Promise<LeaderboardResponse> => {
    const {
    month,
    year,
    branchId,
    search,
    page,
    limit,
    } = filters;

    /*
    * Retrieve authenticated user's branch access.
    */
    const access = await getLeaderboardAccess(userId);

    /*
    * Branch accounts cannot override their
    * assigned branch through request filters.
    */
    const effectiveBranchId = access.isBranchAccount
    ? access.branchId
    : branchId;

  /*
   * ==========================================
   * 1. DATE RANGE (PHILIPPINE TIME)
   * ==========================================
   *
   * If month is undefined, retrieve the
   * entire selected year.
   */
  const startDate = new Date(
    Date.UTC(
      year,
      month ? month - 1 : 0,
      1,
      -8
    )
  );

  const endDate = new Date(
    Date.UTC(
      year,
      month ?? 12,
      1,
      -8
    )
  );

  /*
   * ==========================================
   * 2. GROUP SALES BY AGENT
   * ==========================================
   */
  const groupedSales = await prisma.commissionScan.groupBy({
    by: ["claimedByAgentId"],

    where: {
      scannedAt: {
        gte: startDate,
        lt: endDate,
      },

      ...(branchId && {
        branchId,
      }),
    },

    _count: {
      claimedByAgentId: true,
    },

    orderBy: [
      {
        _count: {
          claimedByAgentId: "desc",
        },
      },
      {
        claimedByAgentId: "asc",
      },
    ],
  });

  /*
   * ==========================================
   * 3. GENERATE LEADERBOARD SUMMARY
   * ==========================================
   */
  const summary = {
    totalSales: groupedSales.reduce(
      (total, item) =>
        total + item._count.claimedByAgentId,
      0
    ),

    totalAgents: groupedSales.length,

    highestSales:
      groupedSales[0]?._count.claimedByAgentId ?? 0,
  };

  /*
   * Return an empty response if no sales
   * exist for the selected filters.
   */
  if (groupedSales.length === 0) {
    return {
      summary,

      agents: [],

      pagination: {
        total: 0,
        page,
        limit,
        totalPages: 0,
      },
    };
  }

  /*
   * ==========================================
   * 4. RETRIEVE AGENT INFORMATION
   * ==========================================
   */
  const agentIds = groupedSales.map(
    (item) => item.claimedByAgentId
  );

  const agents = await prisma.agent.findMany({
    where: {
      id: {
        in: agentIds,
      },
    },

    select: {
      id: true,
      fullName: true,
      level: true,
    },
  });

  /*
   * Create a lookup map for faster access
   * to agent information.
   */
  const agentMap = new Map(
    agents.map((agent) => [
      agent.id,
      agent,
    ])
  );

  /*
   * ==========================================
   * 5. GENERATE AGENT RANKINGS
   * ==========================================
   *
   * Agents with equal sales share the
   * same ranking.
   */
  let currentRank = 0;
  let previousSales = -1;

  const rankedAgents = groupedSales.flatMap(
    (item, index) => {
      const agent = agentMap.get(
        item.claimedByAgentId
      );

      if (!agent) {
        return [];
      }

      const totalSales =
        item._count.claimedByAgentId;

      if (totalSales !== previousSales) {
        currentRank = index + 1;
        previousSales = totalSales;
      }

      return [
        {
          rank: currentRank,

          agentId: agent.id,

          fullName: agent.fullName,

          level: agent.level,

          totalSales,
        },
      ];
    }
  );

  /*
   * ==========================================
   * 6. SEARCH AGENT NAME
   * ==========================================
   *
   * Apply search after generating rankings
   * to preserve the original agent rank.
   */
  const normalizedSearch =
    search?.trim().toLowerCase();

  const filteredAgents = normalizedSearch
    ? rankedAgents.filter((agent) =>
        agent.fullName
          .toLowerCase()
          .includes(normalizedSearch)
      )
    : rankedAgents;

  /*
   * ==========================================
   * 7. PAGINATION
   * ==========================================
   */
  const total = filteredAgents.length;

  const totalPages = Math.ceil(
    total / limit
  );

  const skip = (page - 1) * limit;

  const paginatedAgents = filteredAgents.slice(
    skip,
    skip + limit
  );

  /*
   * ==========================================
   * 8. RETURN RESPONSE
   * ==========================================
   */
  return {
    summary,

    agents: paginatedAgents,

    pagination: {
      total,
      page,
      limit,
      totalPages,
    },
  };
};

/*
 * ==========================================
 * GET LEADERBOARD BRANCHES
 * ==========================================
 */
export const getLeaderboardBranches = async (
  userId: number
): Promise<LeaderboardBranchesResponse> => {
  const access = await getLeaderboardAccess(userId);

  const branches = await prisma.branch.findMany({
    where: {
      deletedAt: null,

      ...(access.isBranchAccount && {
        branchCode: access.branchId!,
      }),
    },

    select: {
      branchCode: true,
      companyName: true,
      companyId: true,
      location: true,
    },

    orderBy: [
      {
        companyId: "asc",
      },
      {
        branchCode: "asc",
      },
    ],
  });

  return {
    branches,
    access,
  };
};