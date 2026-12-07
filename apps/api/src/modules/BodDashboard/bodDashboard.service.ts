import {
  AgentManagementParams,
  AgentManagementResponse,
  BodDashboardFilterOptionsResponse,
  BodDashboardOverviewResponse,
  BodDashboardFilters,
  BodDashboardFinancialOverviewResponse,
  DashboardLocationPerformanceItem,
  DashboardPerformanceGroup,
  BodDashboardLocationPerformanceResponse,
  DashboardRecruitmentTrendItem,
  BodDashboardRecruitmentOverviewResponse,
  DashboardRecruitmentBranchItem,
  DashboardRecruitmentLevelItem,
} from "@repo/shared";

import {
  AgentStatus,
  Prisma,
} from "../../../generated/prisma";

import prisma from "../../lib/prisma";


// =====================================================
// DATE HELPERS
// Philippine Time (UTC+8)
// =====================================================

const PH_OFFSET = 8 * 60 * 60 * 1000;

const DAY_MS = 24 * 60 * 60 * 1000;

type DashboardRangeParams = Pick<
  BodDashboardFilters,
  "period" | "year" | "startDate" | "endDate"
>;

const createPhilippineDate = (
  year: number,
  month: number,
  day: number
): Date => {
  return new Date(
    Date.UTC(year, month, day) - PH_OFFSET
  );
};

const parsePhilippineDate = (
  value: string
): Date => {

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(
      "Invalid date format. Expected YYYY-MM-DD."
    );
  }

  const [year, month, day] = value
    .split("-")
    .map(Number);

  if (year < 2000 || year > 2100) {
    throw new Error("Invalid date year.");
  }

  const date = createPhilippineDate(
    year,
    month - 1,
    day
  );

  const normalized = new Date(
    date.getTime() + PH_OFFSET
  )
    .toISOString()
    .slice(0, 10);

  if (normalized !== value) {
    throw new Error("Invalid calendar date.");
  }

  return date;
};


// =====================================================
// CURRENT + PREVIOUS PERIOD
// =====================================================

const getDashboardRange = (
  params: DashboardRangeParams
) => {

  const {
    period,
    year,
    startDate,
    endDate,
  } = params;

  const now = new Date(
    Date.now() + PH_OFFSET
  );

  const currentYear = now.getUTCFullYear();

  const currentMonth = now.getUTCMonth();

  const currentDay = now.getUTCDate();

  let start: Date;
  let endExclusive: Date;
  let previousStart: Date;

  switch (period) {

    // =================================================
    // DAILY
    // =================================================

    case "DAILY": {

      start = createPhilippineDate(
        currentYear,
        currentMonth,
        currentDay
      );

      endExclusive = createPhilippineDate(
        currentYear,
        currentMonth,
        currentDay + 1
      );

      previousStart = createPhilippineDate(
        currentYear,
        currentMonth,
        currentDay - 1
      );

      break;
    }


    // =================================================
    // WEEKLY
    // Monday to Sunday
    // =================================================

    case "WEEKLY": {

      const daysFromMonday =
        (now.getUTCDay() + 6) % 7;

      start = createPhilippineDate(
        currentYear,
        currentMonth,
        currentDay - daysFromMonday
      );

      endExclusive = new Date(
        start.getTime() + 7 * DAY_MS
      );

      previousStart = new Date(
        start.getTime() - 7 * DAY_MS
      );

      break;
    }


    // =================================================
    // MONTHLY
    // =================================================

    case "MONTHLY": {

      start = createPhilippineDate(
        currentYear,
        currentMonth,
        1
      );

      endExclusive = createPhilippineDate(
        currentYear,
        currentMonth + 1,
        1
      );

      previousStart = createPhilippineDate(
        currentYear,
        currentMonth - 1,
        1
      );

      break;
    }


    // =================================================
    // ANNUAL / YEARLY
    // =================================================

    case "ANNUAL":
    case "YEARLY": {

      const selectedYear =
        period === "YEARLY"
          ? year
          : currentYear;

      if (
        selectedYear === undefined ||
        !Number.isInteger(selectedYear) ||
        selectedYear < 2000 ||
        selectedYear > 2100
      ) {
        throw new Error(
          "Invalid dashboard year."
        );
      }

      start = createPhilippineDate(
        selectedYear,
        0,
        1
      );

      endExclusive = createPhilippineDate(
        selectedYear + 1,
        0,
        1
      );

      previousStart = createPhilippineDate(
        selectedYear - 1,
        0,
        1
      );

      break;
    }


    // =================================================
    // CUSTOM DATE RANGE
    // =================================================

    case "CUSTOM": {

      if (!startDate || !endDate) {
        throw new Error(
          "Start date and end date are required."
        );
      }

      start = parsePhilippineDate(
        startDate
      );

      const selectedEnd =
        parsePhilippineDate(endDate);

      if (start > selectedEnd) {
        throw new Error(
          "Start date cannot be later than end date."
        );
      }

      // Include the entire selected end date.

      endExclusive = new Date(
        selectedEnd.getTime() + DAY_MS
      );

      // Compare against the immediately preceding
      // date range with the same duration.

      const duration =
        endExclusive.getTime() -
        start.getTime();

      previousStart = new Date(
        start.getTime() - duration
      );

      break;
    }


    default: {
      throw new Error(
        "Invalid dashboard period."
      );
    }
  }

  return {
    start,

    end: new Date(
      endExclusive.getTime() - 1
    ),

    previousStart,

    previousEnd: new Date(
      start.getTime() - 1
    ),
  };
};


// =====================================================
// PERCENTAGE CHANGE
// =====================================================

const calculatePercentageChange = (
  current: number,
  previous: number
) => {

  if (previous === 0) {
    return current > 0
      ? 100
      : 0;
  }

  return Number(
    (
      ((current - previous) / previous) *
      100
    ).toFixed(1)
  );
};


// =====================================================
// AGENT LOCATION FILTER
//
// Agent
//   -> branches AgentBranch[]
//   -> AgentBranch.branchId
//   -> AgentBranch.branch
//   -> Branch.companyId
// =====================================================

const buildAgentLocationWhere = (
  company?: string,
  branch?: string
): Prisma.AgentWhereInput => {

  const hasCompany = Boolean(
    company &&
    company !== "ALL"
  );

  const hasBranch = Boolean(
    branch &&
    branch !== "ALL"
  );


  // Branch + company selected

  if (hasBranch && hasCompany) {

    return {
      branches: {
        some: {
          isActive: true,

          branchId: branch,

          branch: {
            companyId: company,
            deletedAt: null,
          },
        },
      },
    };
  }


  // Only branch selected

  if (hasBranch) {

    return {
      branches: {
        some: {
          isActive: true,

          branchId: branch,
        },
      },
    };
  }


  // Only company selected

  if (hasCompany) {

    return {
      branches: {
        some: {
          isActive: true,

          branch: {
            companyId: company,
            deletedAt: null,
          },
        },
      },
    };
  }

  return {};
};


// =====================================================
// COMMISSION SCAN LOCATION FILTER
//
// CommissionScan.branchId -> Branch.branchCode
// CommissionScan.branch -> Branch
// Branch.companyId -> Company.companyCode
// =====================================================

const buildScanLocationWhere = (
  company?: string,
  branch?: string
): Prisma.CommissionScanWhereInput => {

  const hasCompany = Boolean(
    company &&
    company !== "ALL"
  );

  const hasBranch = Boolean(
    branch &&
    branch !== "ALL"
  );


  if (hasBranch && hasCompany) {

    return {
      branchId: branch,

      branch: {
        companyId: company,
        deletedAt: null,
      },
    };
  }


  if (hasBranch) {

    return {
      branchId: branch,
    };
  }


  if (hasCompany) {

    return {
      branch: {
        companyId: company,
        deletedAt: null,
      },
    };
  }

  return {};
};


// =====================================================
// TREND BUCKETS
// =====================================================

const createBuckets = (
  start: Date,
  end: Date,
  bucketCount = 8
) => {

  const startTime = start.getTime();

  const endTime = end.getTime();

  const duration =
    endTime -
    startTime +
    1;

  const bucketSize =
    duration / bucketCount;

  return Array.from(
    {
      length: bucketCount,
    },

    (_, index) => {

      const bucketStart = new Date(
        startTime +
        bucketSize * index
      );

      const bucketEnd =
        index === bucketCount - 1
          ? new Date(endTime)
          : new Date(
              startTime +
              bucketSize * (index + 1)
            );

      return {
        start: bucketStart,

        end: bucketEnd,

        isLast:
          index === bucketCount - 1,
      };
    }
  );
};


// =====================================================
// COUNT TREND
// =====================================================

const bucketDates = (
  dates: Date[],
  start: Date,
  end: Date
) => {

  const buckets = createBuckets(
    start,
    end
  );

  return buckets.map((bucket) => {

    return dates.filter((date) => {

      if (bucket.isLast) {

        return (
          date >= bucket.start &&
          date <= bucket.end
        );
      }

      return (
        date >= bucket.start &&
        date < bucket.end
      );

    }).length;

  });
};


// =====================================================
// AMOUNT TREND
// =====================================================

const bucketAmounts = (
  rows: {
    date: Date;
    amount: number;
  }[],
  start: Date,
  end: Date
) => {

  const buckets = createBuckets(
    start,
    end
  );

  return buckets.map((bucket) => {

    return rows
      .filter((row) => {

        if (bucket.isLast) {

          return (
            row.date >= bucket.start &&
            row.date <= bucket.end
          );
        }

        return (
          row.date >= bucket.start &&
          row.date < bucket.end
        );
      })

      .reduce(
        (total, row) =>
          total + row.amount,
        0
      );

  });
};


// =====================================================
// CUMULATIVE TREND
//
// Used for TOTAL AGENTS.
// =====================================================

const makeCumulativeTrend = (
  startingValue: number,
  values: number[]
) => {

  let runningTotal = startingValue;

  return values.map((value) => {

    runningTotal += value;

    return runningTotal;
  });
};



// =====================================================
// COMMISSION TRANSACTION LOCATION FILTER
// =====================================================

const buildCommissionLocationWhere = (
  company?: string,
  branch?: string
): Prisma.CommissionTransactionWhereInput => {

  const scanLocationWhere =
    buildScanLocationWhere(company, branch);

  if (Object.keys(scanLocationWhere).length === 0) {
    return {};
  }

  return {
    commissionScan: {
      is: scanLocationWhere,
    },
  };
};


// =====================================================
// ROUND MONETARY VALUES
// =====================================================

const roundMoney = (value: number): number => {
  return Math.round(value * 100) / 100;
};


// =====================================================
// CALCULATE PERCENTAGE
// =====================================================

const calculateShare = (
  value: number,
  total: number
): number => {

  if (total === 0) {
    return 0;
  }

  return Number(
    ((value / total) * 100).toFixed(1)
  );
};



// =====================================================
// REGISTRATION LOCATION FILTER
// =====================================================

const buildRegistrationLocationWhere = (
  company?: string,
  branch?: string
): Prisma.AgentRegistrationLogWhereInput => {

  const hasCompany = Boolean(
    company && company !== "ALL"
  );

  const hasBranch = Boolean(
    branch && branch !== "ALL"
  );

  return {
    ...(hasBranch
      ? {
          branchId: branch,
        }
      : {}),

    ...(hasCompany
      ? {
          branch: {
            companyId: company,
          },
        }
      : {}),
  };
};


// =====================================================
// PERFORMANCE ACCUMULATOR
// =====================================================

interface PerformanceAccumulator {
  id: string;

  code: string;

  name: string;

  agentIds: Set<string>;

  productiveAgentIds: Set<string>;

  totalLoans: number;

  totalLoanAmount: number;

  totalCommission: number;
}


// =====================================================
// CREATE PERFORMANCE GROUP
// =====================================================

const createPerformanceGroup = (
  id: string,
  code: string,
  name: string
): PerformanceAccumulator => {

  return {
    id,

    code,

    name,

    agentIds: new Set<string>(),

    productiveAgentIds: new Set<string>(),

    totalLoans: 0,

    totalLoanAmount: 0,

    totalCommission: 0,
  };
};


// =====================================================
// RECRUITMENT TREND GRANULARITY
// =====================================================

type RecruitmentGranularity =
  | "HOUR"
  | "DAY"
  | "WEEK"
  | "MONTH";


// =====================================================
// DETERMINE RECRUITMENT GRANULARITY
// =====================================================

const getRecruitmentGranularity = (
  filters: BodDashboardFilters,
  start: Date,
  end: Date
): RecruitmentGranularity => {

  switch (filters.period) {

    case "DAILY":
      return "HOUR";

    case "WEEKLY":
    case "MONTHLY":
      return "DAY";

    case "ANNUAL":
    case "YEARLY":
      return "MONTH";

    case "CUSTOM": {

      const durationDays = Math.ceil(
        (
          end.getTime() -
          start.getTime() +
          1
        ) / DAY_MS
      );

      if (durationDays <= 1) {
        return "HOUR";
      }

      if (durationDays <= 31) {
        return "DAY";
      }

      if (durationDays <= 90) {
        return "WEEK";
      }

      return "MONTH";
    }

    default:
      return "DAY";
  }
};


// =====================================================
// CREATE RECRUITMENT TREND BUCKETS
// =====================================================

const createRecruitmentTrendBuckets = (
  filters: BodDashboardFilters,
  start: Date,
  end: Date
): DashboardRecruitmentTrendItem[] => {

  const granularity =
    getRecruitmentGranularity(
      filters,
      start,
      end
    );

  const buckets:
    DashboardRecruitmentTrendItem[] = [];

  const endExclusive =
    end.getTime() + 1;

  let cursor = new Date(start);


  while (cursor.getTime() < endExclusive) {

    const shiftedDate = new Date(
      cursor.getTime() + PH_OFFSET
    );

    let next: Date;

    let label: string;


    // =================================================
    // HOURLY
    // =================================================

    if (granularity === "HOUR") {

      next = new Date(
        cursor.getTime() +
        60 * 60 * 1000
      );

      label = new Intl.DateTimeFormat(
        "en-PH",
        {
          hour: "numeric",
          hour12: true,
          timeZone: "Asia/Manila",
        }
      ).format(cursor);
    }


    // =================================================
    // DAILY
    // =================================================

    else if (granularity === "DAY") {

      next = new Date(
        cursor.getTime() + DAY_MS
      );

      label = new Intl.DateTimeFormat(
        "en-PH",
        {
          month: "short",
          day: "numeric",
          timeZone: "Asia/Manila",
        }
      ).format(cursor);
    }


    // =================================================
    // WEEKLY
    // =================================================

    else if (granularity === "WEEK") {

      const daysUntilNextMonday =
        7 - ((shiftedDate.getUTCDay() + 6) % 7);

      next = new Date(
        cursor.getTime() +
        daysUntilNextMonday * DAY_MS
      );

      label = new Intl.DateTimeFormat(
        "en-PH",
        {
          month: "short",
          day: "numeric",
          timeZone: "Asia/Manila",
        }
      ).format(cursor);
    }


    // =================================================
    // MONTHLY
    // =================================================

    else {

      next = createPhilippineDate(

        shiftedDate.getUTCFullYear(),

        shiftedDate.getUTCMonth() + 1,

        1
      );

      label = new Intl.DateTimeFormat(
        "en-PH",
        {
          month: "short",

          ...(filters.period === "CUSTOM"
            ? {
                year: "numeric",
              }
            : {}),

          timeZone: "Asia/Manila",
        }
      ).format(cursor);
    }


    // =================================================
    // CLAMP BUCKET TO SELECTED END DATE
    // =================================================

    const bucketEndExclusive = Math.min(

      next.getTime(),

      endExclusive
    );


    buckets.push({

      label,

      startDate:
        cursor.toISOString(),

      endDate:
        new Date(
          bucketEndExclusive - 1
        ).toISOString(),

      registrations: 0,

      approved: 0,

      rejected: 0,
    });


    cursor = new Date(
      bucketEndExclusive
    );
  }


  return buckets;
};


// =====================================================
// BOD DASHBOARD OVERVIEW
// =====================================================

export const getBodDashboardOverview =
  async (
    filters: BodDashboardFilters
  ): Promise<BodDashboardOverviewResponse> => {

    // =================================================
    // DATE RANGE
    // =================================================

    const {
      start,
      end,
      previousStart,
      previousEnd,
    } = getDashboardRange(filters);


    // =================================================
    // AGENT LOCATION FILTER
    // =================================================

    const agentLocationWhere =
      buildAgentLocationWhere(
        filters.company,
        filters.branch
      );


    // =================================================
    // AGENT STATUS AND LEVEL DISTRIBUTION
    // =================================================

    const [
      agentStatusGrouped,
      agentLevelGrouped,
    ] = await Promise.all([

      prisma.agent.groupBy({
        by: ["status"],

        where: {
          ...agentLocationWhere,

          deletedAt: null,

          createdAt: {
            lte: end,
          },
        },

        _count: {
          _all: true,
        },
      }),


      prisma.agent.groupBy({
        by: ["level"],

        where: {
          ...agentLocationWhere,

          deletedAt: null,

          createdAt: {
            lte: end,
          },
        },

        _count: {
          _all: true,
        },
      }),

    ]);


    const agentStatusDistribution =
      agentStatusGrouped.map((item) => ({
        name: item.status,

        value: item._count._all,
      }));


    const agentLevelDistribution =
      agentLevelGrouped.map((item) => ({
        level: item.level,

        value: item._count._all,
      }));


    // =================================================
    // SCAN LOCATION FILTER
    // =================================================

    const scanLocationWhere =
      buildScanLocationWhere(
        filters.company,
        filters.branch
      );


    // Only add commissionScan relation filtering
    // when company/branch is actually selected.

    const hasScanLocationFilter =
      Object.keys(
        scanLocationWhere
      ).length > 0;


    const commissionLocationWhere:
      Prisma.CommissionTransactionWhereInput =
        hasScanLocationFilter
          ? {
              commissionScan: {
                is: scanLocationWhere,
              },
            }
          : {};


    // =================================================
    // TOP PERFORMING AGENTS
    // BASED ON DIRECT SALES
    // =================================================


    // -------------------------------------------------
    // 1. Count direct client sales per agent
    // -------------------------------------------------

    const performanceScans =
      await prisma.commissionScan.groupBy({

        by: ["claimedByAgentId"],

        where: {
          ...scanLocationWhere,

          scannedAt: {
            gte: start,
            lte: end,
          },

          agent: {
            is: {
              ...agentLocationWhere,

              deletedAt: null,
            },
          },
        },

        _count: {
          claimedByAgentId: true,
        },
      });


    // -------------------------------------------------
    // 2. Build direct sales count map
    // -------------------------------------------------

    const loanCountMap =
      new Map<string, number>(
        performanceScans.map((scan) => [
          scan.claimedByAgentId,

          scan._count.claimedByAgentId,
        ])
      );


    // -------------------------------------------------
    // 3. Get candidate agent IDs
    // -------------------------------------------------

    const candidateAgentIds =
      Array.from(
        loanCountMap.keys()
      );


    // -------------------------------------------------
    // 4. Retrieve agent information
    // -------------------------------------------------

    const performanceAgents =
      candidateAgentIds.length > 0
        ? await prisma.agent.findMany({

            where: {
              id: {
                in: candidateAgentIds,
              },

              ...agentLocationWhere,

              deletedAt: null,
            },

            select: {
              id: true,

              agentCode: true,

              fullName: true,

              level: true,

              status: true,

              consecutiveMonthsActive: true,
            },
          })
        : [];


    // -------------------------------------------------
    // 5. Rank agents based exclusively on direct sales
    // -------------------------------------------------

    const rankedAgents =
      performanceAgents

        .map((agent) => ({

          agentId: agent.id,

          agentCode: agent.agentCode,

          agentName: agent.fullName,

          level: agent.level,

          status: agent.status,

          loans:
            loanCountMap.get(agent.id) ?? 0,

          streak:
            agent.consecutiveMonthsActive,

        }))

        .sort((first, second) => {

          // Primary: Highest direct sales count

          if (second.loans !== first.loans) {
            return second.loans - first.loans;
          }

          // Secondary: Alphabetical order

          return (
            first.agentName.localeCompare(
              second.agentName
            ) ||

            first.agentId.localeCompare(
              second.agentId
            )
          );

        })

        .slice(0, 10);


    // -------------------------------------------------
    // 6. Retrieve commission totals for display only
    // -------------------------------------------------

    const rankedAgentIds =
      rankedAgents.map(
        (agent) => agent.agentId
      );


    const commissionRows =
      rankedAgentIds.length > 0
        ? await prisma.commissionTransaction.groupBy({

            by: ["receiverAgentId"],

            where: {
              receiverAgentId: {
                in: rankedAgentIds,
              },

              createdAt: {
                gte: start,
                lte: end,
              },

              ...commissionLocationWhere,
            },

            _sum: {
              commissionAmount: true,
            },
          })
        : [];


    // -------------------------------------------------
    // 7. Build commission amount map
    // -------------------------------------------------

    const commissionMap =
      new Map<string, number>(

        commissionRows.map((transaction) => [

          transaction.receiverAgentId,

          Number(
            transaction._sum.commissionAmount ?? 0
          ),

        ])
      );


    // -------------------------------------------------
    // 8. Build final leaderboard response
    // -------------------------------------------------

    const topPerformingAgents =
      rankedAgents.map((agent, index) => ({

        ...agent,

        rank: index + 1,

        totalCommission:
          commissionMap.get(agent.agentId) ?? 0,

      }));


    // =================================================
    // AGENTS
    // =================================================

    const [
      totalAgents,
      previousTotalAgents,
      activeAgents,
      currentPeriodAgents,
    ] = await Promise.all([


      // Current total agents

      prisma.agent.count({

        where: {
          ...agentLocationWhere,

          deletedAt: null,

          createdAt: {
            lte: end,
          },
        },
      }),


      // Total agents at the end
      // of previous period

      prisma.agent.count({

        where: {
          ...agentLocationWhere,

          deletedAt: null,

          createdAt: {
            lte: previousEnd,
          },
        },
      }),


      // Current active agents

      prisma.agent.count({

        where: {
          ...agentLocationWhere,

          deletedAt: null,

          status: AgentStatus.ACTIVE,

          createdAt: {
            lte: end,
          },
        },
      }),


      // Agents created during
      // current selected period

      prisma.agent.findMany({

        where: {
          ...agentLocationWhere,

          deletedAt: null,

          createdAt: {
            gte: start,
            lte: end,
          },
        },

        select: {
          createdAt: true,
        },
      }),

    ]);


    // =================================================
    // LOANS / CLIENTS SCANNED
    // =================================================

    const [
      currentScans,
      previousLoanCount,
    ] = await Promise.all([

      prisma.commissionScan.findMany({

        where: {
          ...scanLocationWhere,

          scannedAt: {
            gte: start,
            lte: end,
          },
        },

        select: {
          scannedAt: true,

          client: {
            select: {
              loanAmount: true,
            },
          },
        },
      }),


      prisma.commissionScan.count({

        where: {
          ...scanLocationWhere,

          scannedAt: {
            gte: previousStart,
            lte: previousEnd,
          },
        },
      }),

    ]);


    const loansDisbursed =
      currentScans.length;


    const totalLoanAmount =
      currentScans.reduce(

        (total, scan) => {

          return (
            total +
            Number(
              scan.client.loanAmount ?? 0
            )
          );
        },

        0
      );


    // =================================================
    // COMMISSIONS
    // =================================================

    const [
      currentCommissions,
      previousCommissionAggregate,
    ] = await Promise.all([

      prisma.commissionTransaction.findMany({

        where: {
          ...commissionLocationWhere,

          createdAt: {
            gte: start,
            lte: end,
          },
        },

        select: {
          createdAt: true,

          commissionAmount: true,
        },
      }),


      prisma.commissionTransaction.aggregate({

        where: {
          ...commissionLocationWhere,

          createdAt: {
            gte: previousStart,
            lte: previousEnd,
          },
        },

        _sum: {
          commissionAmount: true,
        },
      }),

    ]);


    const commissionsPaid =
      currentCommissions.reduce(

        (total, transaction) => {

          return (
            total +
            Number(
              transaction.commissionAmount
            )
          );
        },

        0
      );


    const previousCommissionsPaid =
      Number(
        previousCommissionAggregate
          ._sum
          .commissionAmount ?? 0
      );


    // =================================================
    // TRENDS
    // =================================================


    // Registrations during selected period

    const agentRegistrationTrend =
      bucketDates(

        currentPeriodAgents.map(
          (agent) => agent.createdAt
        ),

        start,

        end
      );


    // Convert registrations into cumulative
    // total-agent numbers.

    const agentTrend =
      makeCumulativeTrend(
        previousTotalAgents,
        agentRegistrationTrend
      );


    // Number of loans/scans per bucket

    const loanTrend =
      bucketDates(

        currentScans.map(
          (scan) => scan.scannedAt
        ),

        start,

        end
      );


    // Commission amount per bucket

    const commissionTrend =
      bucketAmounts(

        currentCommissions.map(
          (transaction) => ({

            date: transaction.createdAt,

            amount: Number(
              transaction.commissionAmount
            ),

          })
        ),

        start,

        end
      );


    // =================================================
    // RESPONSE
    // =================================================

    return {

      totalAgents: {

        value: totalAgents,

        previousValue: previousTotalAgents,

        percentageChange:
          calculatePercentageChange(
            totalAgents,
            previousTotalAgents
          ),

        trend: agentTrend,
      },


      activeAgents: {

        value: activeAgents,

        percentageOfTotal:
          totalAgents > 0
            ? Number(
                (
                  (activeAgents / totalAgents) *
                  100
                ).toFixed(1)
              )
            : 0,
      },


      loansDisbursed: {

        value: loansDisbursed,

        previousValue: previousLoanCount,

        percentageChange:
          calculatePercentageChange(
            loansDisbursed,
            previousLoanCount
          ),

        totalLoanAmount,

        trend: loanTrend,
      },


      commissionsPaid: {

        value: commissionsPaid,

        previousValue: previousCommissionsPaid,

        percentageChange:
          calculatePercentageChange(
            commissionsPaid,
            previousCommissionsPaid
          ),

        trend: commissionTrend,
      },


      agentStatusDistribution,

      agentLevelDistribution,

      topPerformingAgents,


      range: {

        start: start.toISOString(),

        end: end.toISOString(),
      },

    };
  };


// =====================================================
// AGENT MANAGEMENT
// =====================================================

export const getAgentManagementService =
  async (
    params: AgentManagementParams
  ): Promise<AgentManagementResponse> => {


    // =================================================
    // PAGINATION
    // =================================================

    const page =
      Math.max(
        params.page ?? 1,
        1
      );


    const pageSize =
      Math.min(
        Math.max(
          params.pageSize ?? 10,
          1
        ),
        100
      );


    const skip =
      (page - 1) * pageSize;


    // =================================================
    // DATE RANGE
    //
    // Reuse the dashboard date helper.
    // =================================================

    const {
      start,
      end,
    } = getDashboardRange({

      period:
        params.period ?? "MONTHLY",

      year:
        params.year,

      startDate:
        params.startDate,

      endDate:
        params.endDate,

    });


    // =================================================
    // AGENT FILTER
    // =================================================

    const where: Prisma.AgentWhereInput = {

      deletedAt: null,
    };


    if (
      params.level &&
      params.level !== "ALL"
    ) {
      where.level = params.level;
    }


    if (
      params.status &&
      params.status !== "ALL"
    ) {
      where.status = params.status;
    }


    if (
      params.branch &&
      params.branch !== "ALL"
    ) {

      where.branches = {

        some: {

          branchId: params.branch,

          isActive: true,
        },
      };

    } else if (
      params.company &&
      params.company !== "ALL"
    ) {

      where.branches = {

        some: {

          isActive: true,

          branch: {

            companyId: params.company,

            deletedAt: null,
          },
        },
      };
    }


    // =================================================
    // MAIN QUERY
    // =================================================

    const [
      agents,
      total,
    ] = await Promise.all([

      prisma.agent.findMany({

        where,

        skip,

        take: pageSize,

        orderBy: [
          {
            fullName: "asc",
          },
        ],

        select: {

          id: true,

          agentCode: true,

          fullName: true,

          level: true,

          status: true,


          parentAgent: {

            select: {

              id: true,

              fullName: true,

              agentCode: true,
            },
          },


          branches: {

            where: {

              isActive: true,
            },

            orderBy: {

              assignedAt: "desc",
            },

            take: 1,

            select: {

              branch: {

                select: {

                  branchCode: true,

                  companyName: true,

                  location: true,
                },
              },
            },
          },
        },
      }),


      prisma.agent.count({

        where,
      }),

    ]);


    if (agents.length === 0) {

      return {

        data: [],

        page,

        pageSize,

        total,

        totalPages:
          Math.ceil(
            total / pageSize
          ),
      };
    }


    const agentIds =
      agents.map(
        (agent) => agent.id
      );


    // =================================================
    // SALES
    //
    // Sales = sum of client loanAmount for scans
    // claimed by each agent.
    // =================================================

    const scans =
      await prisma.commissionScan.findMany({

        where: {

          claimedByAgentId: {

            in: agentIds,
          },

          scannedAt: {

            gte: start,

            lte: end,
          },
        },

        select: {

          claimedByAgentId: true,

          client: {

            select: {

              loanAmount: true,
            },
          },
        },
      });


    const salesMap =
      new Map<string, number>();


    for (const scan of scans) {

      const amount = Number(
        scan.client.loanAmount ?? 0
      );

      salesMap.set(

        scan.claimedByAgentId,

        (
          salesMap.get(
            scan.claimedByAgentId
          ) ?? 0
        ) + amount

      );
    }


    // =================================================
    // COMMISSION
    //
    // Commission = all commission received by agent.
    // =================================================

    const commissions =
      await prisma.commissionTransaction.findMany({

        where: {

          receiverAgentId: {

            in: agentIds,
          },

          createdAt: {

            gte: start,

            lte: end,
          },
        },

        select: {

          receiverAgentId: true,

          commissionAmount: true,
        },
      });


    const commissionMap =
      new Map<string, number>();


    for (const transaction of commissions) {

      const amount = Number(
        transaction.commissionAmount
      );

      commissionMap.set(

        transaction.receiverAgentId,

        (
          commissionMap.get(
            transaction.receiverAgentId
          ) ?? 0
        ) + amount

      );
    }


    // =================================================
    // RESPONSE
    // =================================================

    const data =
      agents.map((agent) => {

        const latestBranch =
          agent.branches[0]?.branch;


        return {

          id: agent.id,

          agentCode: agent.agentCode,

          name: agent.fullName,

          level: agent.level,


          upline:
            agent.parentAgent
              ? {

                  id:
                    agent.parentAgent.id,

                  name:
                    agent.parentAgent.fullName,

                  agentCode:
                    agent.parentAgent.agentCode,
                }
              : null,


          branch:
            latestBranch
              ? {

                  branchCode:
                    latestBranch.branchCode,

                  branchName:
                    latestBranch.companyName ??
                    latestBranch.location ??
                    latestBranch.branchCode,
                }
              : null,


          status: agent.status,


          sales:
            salesMap.get(agent.id) ?? 0,


          commission:
            commissionMap.get(agent.id) ?? 0,

        };
      });


    return {

      data,

      page,

      pageSize,

      total,

      totalPages:
        Math.ceil(
          total / pageSize
        ),
    };
  };


// =====================================================
// COMMISSION PAYOUTS TREND
// =====================================================

export const getCommissionPayoutsTrend =
  async (
    year: number
  ) => {

    const startDate = new Date(
      Date.UTC(year, 0, 1)
    );

    const endDate = new Date(
      Date.UTC(year + 1, 0, 1)
    );


    const commissions =
      await prisma.commissionTransaction.findMany({

        where: {

          createdAt: {

            gte: startDate,

            lt: endDate,
          },
        },

        select: {

          commissionAmount: true,

          createdAt: true,
        },
      });


    const months = [

      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",

    ];


    const totals =
      Array(12).fill(0) as number[];


    for (const commission of commissions) {

      const month =
        commission.createdAt.getUTCMonth();

      totals[month] +=
        Number(
          commission.commissionAmount
        );
    }


    return months.map((month, index) => ({

      month,

      payout:
        Math.round(
          totals[index] * 100
        ) / 100,

    }));
  };


// =====================================================
// LOAN DISBURSEMENTS VS COMMISSION TREND
// =====================================================

export const getLoanCommissionTrend =
  async (
    year: number
  ) => {

    const startDate = new Date(
      Date.UTC(year, 0, 1)
    );

    const endDate = new Date(
      Date.UTC(year + 1, 0, 1)
    );


    const transactions =
      await prisma.commissionTransaction.findMany({

        where: {

          createdAt: {

            gte: startDate,

            lt: endDate,
          },
        },

        select: {

          commissionScanId: true,

          saleAmount: true,

          commissionAmount: true,

          createdAt: true,
        },
      });


    const months = [

      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",

    ];


    const result =
      months.map((month) => ({

        month,

        loanDisbursementAmount: 0,

        commissions: 0,

      }));


    // Prevent counting the same loan sale multiple
    // times when commissions go to multiple agents.

    const countedSales =
      new Set<string>();


    for (const transaction of transactions) {

      const monthIndex =
        transaction.createdAt.getUTCMonth();


      const saleKey =
        transaction.commissionScanId;


      if (!countedSales.has(saleKey)) {

        result[monthIndex].loanDisbursementAmount +=
          Number(
            transaction.saleAmount
          );

        countedSales.add(saleKey);
      }


      result[monthIndex].commissions +=
        Number(
          transaction.commissionAmount
        );
    }


    return result.map((item) => ({

      ...item,

      loanDisbursementAmount:
        Math.round(
          item.loanDisbursementAmount * 100
        ) / 100,

      commissions:
        Math.round(
          item.commissions * 100
        ) / 100,

    }));
  };


// =====================================================
// BOD DASHBOARD FILTER OPTIONS
// =====================================================

export const getBodDashboardFilterOptions =
  async (): Promise<BodDashboardFilterOptionsResponse> => {

    const [
      companies,
      branches,
    ] = await Promise.all([


      // =================================================
      // COMPANIES
      // =================================================

      prisma.company.findMany({

        where: {

          deletedAt: null,
        },

        select: {

          companyCode: true,

          companyName: true,
        },

        orderBy: {

          companyCode: "asc",
        },
      }),


      // =================================================
      // BRANCHES
      // =================================================

      prisma.branch.findMany({

        where: {

          deletedAt: null,
        },

        select: {

          branchCode: true,

          companyName: true,

          companyId: true,
        },

        orderBy: {

          branchCode: "asc",
        },
      }),

    ]);


    return {

      companies,

      branches,
    };
  };


// =====================================================
// BOD DASHBOARD - COMMISSION FINANCIAL OVERVIEW
// =====================================================

export const getBodDashboardFinancialOverview =
  async (
    filters: BodDashboardFilters
  ): Promise<BodDashboardFinancialOverviewResponse> => {

    // =================================================
    // DATE RANGE
    // =================================================

    const { start, end } =
      getDashboardRange(filters);

    const dateFilter = {
      gte: start,
      lte: end,
    };


    // =================================================
    // LOCATION FILTERS
    // =================================================

    const commissionLocationWhere =
      buildCommissionLocationWhere(
        filters.company,
        filters.branch
      );

    const scanLocationWhere =
      buildScanLocationWhere(
        filters.company,
        filters.branch
      );

    const hasLocationFilter =
      Object.keys(scanLocationWhere).length > 0;


    // =================================================
    // VALID COMMISSION TYPES
    //
    // WITHDRAW must not be included in earnings.
    // =================================================

    const commissionTypeWhere:
      Prisma.CommissionTransactionWhereInput = {
        commissionType: {
          in: ["DIRECT", "DOWNLINE"],
        },
      };


    // =================================================
    // COMMISSIONS EARNED DURING PERIOD
    // =================================================

    const earnedWhere:
      Prisma.CommissionTransactionWhereInput = {

        ...commissionLocationWhere,

        ...commissionTypeWhere,

        createdAt: dateFilter,
      };


    // =================================================
    // WITHDRAWAL LOCATION FILTER
    //
    // Attribute withdrawals using linked transactions
    // or linked commission scans.
    // =================================================

    const withdrawalLocationWhere:
      Prisma.CreditWithdrawalRequestWhereInput =
        hasLocationFilter
          ? {
              OR: [
                {
                  commissionTransaction: {
                    is: commissionLocationWhere,
                  },
                },
                {
                  commissionTransactionId: null,

                  commissionScan: {
                    is: scanLocationWhere,
                  },
                },
              ],
            }
          : {};


    // =================================================
    // EXECUTE FINANCIAL QUERIES
    // =================================================

    const [
      commissionBreakdownRows,
      paidAggregate,
      unpaidAggregate,
      creditReleaseAggregate,
      pendingWithdrawals,
      completedWithdrawals,
    ] = await Promise.all([


      // ===============================================
      // DIRECT AND DOWNLINE COMMISSION BREAKDOWN
      // ===============================================

      prisma.commissionTransaction.groupBy({

        by: ["commissionType"],

        where: earnedWhere,

        _sum: {
          commissionAmount: true,
        },
      }),


      // ===============================================
      // COMMISSIONS ACTUALLY PAID DURING PERIOD
      // ===============================================

      prisma.commissionTransaction.aggregate({

        where: {

          ...commissionLocationWhere,

          ...commissionTypeWhere,

          paymentStatus: "PAID",

          paidAt: dateFilter,
        },

        _sum: {
          commissionAmount: true,
        },
      }),


      // ===============================================
      // CURRENTLY UNPAID COMMISSIONS FROM PERIOD
      // ===============================================

      prisma.commissionTransaction.aggregate({

        where: {

          ...earnedWhere,

          paymentStatus: "UNPAID",
        },

        _sum: {
          commissionAmount: true,
        },
      }),


      // ===============================================
      // CREDIT RELEASES
      //
      // ALL LOCATIONS:
      // Use the actual releasedCredit amount.
      //
      // FILTERED LOCATION:
      // Use linked commission transactions to avoid
      // counting the entire release for every branch.
      // ===============================================

      hasLocationFilter

        ? prisma.commissionTransaction.aggregate({

            where: {

              ...commissionLocationWhere,

              commissionType: "DOWNLINE",

              creditReleaseId: {
                not: null,
              },

              creditRelease: {
                is: {
                  createdAt: dateFilter,
                },
              },
            },

            _sum: {
              commissionAmount: true,
            },
          }).then((result) =>
            Number(
              result._sum.commissionAmount ?? 0
            )
          )

        : prisma.agentCreditRelease.aggregate({

            where: {
              createdAt: dateFilter,
            },

            _sum: {
              releasedCredit: true,
            },
          }).then((result) =>
            Number(
              result._sum.releasedCredit ?? 0
            )
          ),


      // ===============================================
      // PENDING WITHDRAWALS
      // ===============================================

      prisma.creditWithdrawalRequest.aggregate({

        where: {

          ...withdrawalLocationWhere,

          purpose: "WITHDRAWAL",

          status: "PENDING",

          requestedAt: dateFilter,
        },

        _count: {
          _all: true,
        },

        _sum: {
          amount: true,
        },
      }),


      // ===============================================
      // COMPLETED WITHDRAWALS
      // ===============================================

      prisma.creditWithdrawalRequest.aggregate({

        where: {

          ...withdrawalLocationWhere,

          purpose: "WITHDRAWAL",

          status: "COMPLETED",

          completedAt: dateFilter,
        },

        _count: {
          _all: true,
        },

        _sum: {
          amount: true,
        },
      }),

    ]);


    // =================================================
    // COMMISSION BREAKDOWN
    // =================================================

    const directCommission = Number(

      commissionBreakdownRows.find(
        (item) =>
          item.commissionType === "DIRECT"
      )?._sum.commissionAmount ?? 0

    );

    const downlineCommission = Number(

      commissionBreakdownRows.find(
        (item) =>
          item.commissionType === "DOWNLINE"
      )?._sum.commissionAmount ?? 0

    );


    // =================================================
    // TOTAL COMMISSION EARNED
    // =================================================

    const totalCommissionEarned =
      directCommission + downlineCommission;


    // =================================================
    // RESPONSE
    // =================================================

    return {

      totalCommissionEarned:
        roundMoney(totalCommissionEarned),

      totalCommissionPaid:
        roundMoney(
          Number(
            paidAggregate._sum.commissionAmount ?? 0
          )
        ),

      totalUnpaidCommission:
        roundMoney(
          Number(
            unpaidAggregate._sum.commissionAmount ?? 0
          )
        ),

      totalCreditReleased:
        roundMoney(creditReleaseAggregate),


      commissionBreakdown: {

        directCommission:
          roundMoney(directCommission),

        downlineCommission:
          roundMoney(downlineCommission),

        directPercentage:
          calculateShare(
            directCommission,
            totalCommissionEarned
          ),

        downlinePercentage:
          calculateShare(
            downlineCommission,
            totalCommissionEarned
          ),
      },


      withdrawals: {

        pendingCount:
          pendingWithdrawals._count._all,

        pendingAmount:
          roundMoney(
            Number(
              pendingWithdrawals._sum.amount ?? 0
            )
          ),

        completedCount:
          completedWithdrawals._count._all,

        completedAmount:
          roundMoney(
            Number(
              completedWithdrawals._sum.amount ?? 0
            )
          ),
      },


      range: {
        start: start.toISOString(),

        end: end.toISOString(),
      },
    };
  };


// =====================================================
// BOD DASHBOARD - LOCATION PERFORMANCE
// =====================================================

export const getBodDashboardLocationPerformance =
  async (
    filters: BodDashboardFilters
  ): Promise<BodDashboardLocationPerformanceResponse> => {

    // =================================================
    // DATE RANGE
    // =================================================

    const { start, end } =
      getDashboardRange(filters);

    const dateFilter = {
      gte: start,
      lte: end,
    };


    // =================================================
    // DETERMINE GROUPING
    // =================================================

    const hasCompany = Boolean(
      filters.company &&
      filters.company !== "ALL"
    );

    const hasBranch = Boolean(
      filters.branch &&
      filters.branch !== "ALL"
    );

    const groupBy: DashboardPerformanceGroup =
      hasBranch
        ? "AGENT"
        : hasCompany
          ? "BRANCH"
          : "COMPANY";


    // =================================================
    // LOCATION FILTERS
    // =================================================

    const agentLocationWhere =
      buildAgentLocationWhere(
        filters.company,
        filters.branch
      );

    const scanLocationWhere =
      buildScanLocationWhere(
        filters.company,
        filters.branch
      );

    const commissionLocationWhere =
      buildCommissionLocationWhere(
        filters.company,
        filters.branch
      );


    // =================================================
    // FETCH PERFORMANCE DATA
    // =================================================

    const [
      companies,
      branches,
      agents,
      scans,
      commissions,
    ] = await Promise.all([


      // ===============================================
      // COMPANIES
      // ===============================================

      groupBy === "COMPANY"

        ? prisma.company.findMany({

            where: {
              deletedAt: null,
            },

            select: {
              companyCode: true,

              companyName: true,
            },
          })

        : Promise.resolve([]),


      // ===============================================
      // BRANCHES
      // ===============================================

      groupBy === "BRANCH"

        ? prisma.branch.findMany({

            where: {

              companyId: filters.company,

              deletedAt: null,
            },

            select: {

              branchCode: true,

              companyName: true,

              location: true,
            },
          })

        : Promise.resolve([]),


      // ===============================================
      // REGISTERED AGENTS
      // ===============================================

      prisma.agent.findMany({

        where: {

          ...agentLocationWhere,

          deletedAt: null,

          createdAt: {
            lte: end,
          },
        },

        select: {

          id: true,

          agentCode: true,

          fullName: true,

          branches: {

            where: {

              isActive: true,

              ...(hasBranch
                ? {
                    branchId: filters.branch,
                  }
                : {}),

              branch: {

                deletedAt: null,

                ...(hasCompany
                  ? {
                      companyId: filters.company,
                    }
                  : {}),
              },
            },

            select: {

              branchId: true,

              branch: {

                select: {

                  companyId: true,
                },
              },
            },
          },
        },
      }),


      // ===============================================
      // LOANS PROCESSED DURING PERIOD
      // ===============================================

      prisma.commissionScan.findMany({

        where: {

          ...scanLocationWhere,

          scannedAt: dateFilter,
        },

        select: {

          id: true,

          claimedByAgentId: true,

          branchId: true,

          branch: {

            select: {

              companyId: true,

              company: {
                select: {
                  companyName: true,
                },
              },

              companyName: true,
            },
          },

          agent: {

            select: {

              agentCode: true,

              fullName: true,
            },
          },

          client: {

            select: {

              loanAmount: true,
            },
          },
        },
      }),


      // ===============================================
      // COMMISSIONS EARNED DURING PERIOD
      // ===============================================

      prisma.commissionTransaction.findMany({

        where: {

          ...commissionLocationWhere,

          commissionType: {
            in: ["DIRECT", "DOWNLINE"],
          },

          createdAt: dateFilter,
        },

        select: {

          receiverAgentId: true,

          commissionAmount: true,

          receiverAgent: {

            select: {

              agentCode: true,

              fullName: true,
            },
          },

          commissionScan: {

            select: {

              branchId: true,

              branch: {

                select: {

                  companyId: true,

                  companyName: true,

                  company: {
                    select: {
                      companyName: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),

    ]);


    // =================================================
    // PERFORMANCE GROUP MAP
    // =================================================

    const groups =
      new Map<string, PerformanceAccumulator>();

    const ensureGroup = (
      id: string,
      code: string,
      name: string
    ): PerformanceAccumulator => {

      const existing = groups.get(id);

      if (existing) {
        return existing;
      }

      const group =
        createPerformanceGroup(
          id,
          code,
          name
        );

      groups.set(id, group);

      return group;
    };


    // =================================================
    // INITIALIZE COMPANY GROUPS
    // =================================================

    if (groupBy === "COMPANY") {

      for (const company of companies) {

        ensureGroup(

          company.companyCode,

          company.companyCode,

          company.companyName ??
            company.companyCode
        );
      }
    }


    // =================================================
    // INITIALIZE BRANCH GROUPS
    // =================================================

    if (groupBy === "BRANCH") {

      for (const branch of branches) {

        ensureGroup(

          branch.branchCode,

          branch.branchCode,

          branch.branchCode
        );
      }
    }


    // =================================================
    // DISTINCT AGENT COUNTS
    // =================================================

    const allAgentIds =
      new Set<string>();

    const allProductiveAgentIds =
      new Set<string>();


    // =================================================
    // ASSIGN REGISTERED AGENTS TO GROUPS
    // =================================================

    for (const agent of agents) {

      allAgentIds.add(agent.id);

      if (groupBy === "AGENT") {

        const group = ensureGroup(

          agent.id,

          agent.agentCode,

          agent.fullName
        );

        group.agentIds.add(agent.id);

        continue;
      }


      if (agent.branches.length === 0) {

        if (groupBy === "COMPANY") {

          const group = ensureGroup(
            "__UNASSIGNED__",
            "UNASSIGNED",
            "Unassigned Company"
          );

          group.agentIds.add(agent.id);
        }

        continue;
      }


      for (const assignment of agent.branches) {

        if (groupBy === "BRANCH") {

          const group = ensureGroup(

            assignment.branchId,

            assignment.branchId,

            assignment.branchId
          );

          group.agentIds.add(agent.id);
        }


        if (groupBy === "COMPANY") {

          const companyId =
            assignment.branch.companyId ??
            "__UNASSIGNED__";

          const group = ensureGroup(

            companyId,

            companyId === "__UNASSIGNED__"
              ? "UNASSIGNED"
              : companyId,

            companyId === "__UNASSIGNED__"
              ? "Unassigned Company"
              : companyId
          );

          group.agentIds.add(agent.id);
        }
      }
    }


    // =================================================
    // PROCESS LOAN PERFORMANCE
    // =================================================

    let totalLoanAmount = 0;

    for (const scan of scans) {

      const loanAmount =
        Number(scan.client.loanAmount ?? 0);

      let group: PerformanceAccumulator;


      // COMPANY PERFORMANCE

      if (groupBy === "COMPANY") {

        const companyId =
          scan.branch.companyId ??
          "__UNASSIGNED__";

        group = ensureGroup(

          companyId,

          companyId === "__UNASSIGNED__"
            ? "UNASSIGNED"
            : companyId,

          scan.branch.company?.companyName ??
            (
              companyId === "__UNASSIGNED__"
                ? "Unassigned Company"
                : companyId
            )
        );
      }


      // BRANCH PERFORMANCE

      else if (groupBy === "BRANCH") {

        group = ensureGroup(

          scan.branchId,

          scan.branchId,

          scan.branchId
        );
      }


      // AGENT PERFORMANCE

      else {

        group = ensureGroup(

          scan.claimedByAgentId,

          scan.agent.agentCode,

          scan.agent.fullName
        );
      }


      group.totalLoans += 1;

      group.totalLoanAmount += loanAmount;

      group.productiveAgentIds.add(
        scan.claimedByAgentId
      );

      allProductiveAgentIds.add(
        scan.claimedByAgentId
      );

      totalLoanAmount += loanAmount;
    }


    // =================================================
    // PROCESS COMMISSION PERFORMANCE
    // =================================================

    let totalCommission = 0;

    for (const transaction of commissions) {

      const amount = Number(
        transaction.commissionAmount
      );

      let group: PerformanceAccumulator;


      // COMPANY COMMISSION

      if (groupBy === "COMPANY") {

        const companyId =
          transaction.commissionScan.branch.companyId ??
          "__UNASSIGNED__";

        group = ensureGroup(

          companyId,

          companyId === "__UNASSIGNED__"
            ? "UNASSIGNED"
            : companyId,

          transaction.commissionScan.branch.company
            ?.companyName ??
            (
              companyId === "__UNASSIGNED__"
                ? "Unassigned Company"
                : companyId
            )
        );
      }


      // BRANCH COMMISSION

      else if (groupBy === "BRANCH") {

        const branchId =
          transaction.commissionScan.branchId;

        group = ensureGroup(

          branchId,

          branchId,

          branchId
        );
      }


      // AGENT COMMISSION
      //
      // Commission belongs to the receiving agent.

      else {

        group = ensureGroup(

          transaction.receiverAgentId,

          transaction.receiverAgent.agentCode,

          transaction.receiverAgent.fullName
        );
      }


      group.totalCommission += amount;

      totalCommission += amount;
    }


    // =================================================
    // BUILD PERFORMANCE RANKINGS
    // =================================================

    const rankings:
      DashboardLocationPerformanceItem[] =

        Array.from(groups.values())

          .sort((first, second) => {

            // Primary ranking: Loan value

            if (
              second.totalLoanAmount !==
              first.totalLoanAmount
            ) {
              return (
                second.totalLoanAmount -
                first.totalLoanAmount
              );
            }


            // Secondary ranking: Loan count

            if (
              second.totalLoans !==
              first.totalLoans
            ) {
              return (
                second.totalLoans -
                first.totalLoans
              );
            }


            // Final ranking: Alphabetical

            return (
              first.name.localeCompare(second.name) ||
              first.id.localeCompare(second.id)
            );
          })

          .map((group, index) => ({

            rank: index + 1,

            id: group.id,

            code: group.code,

            name: group.name,

            totalAgents:
              group.agentIds.size,

            productiveAgents:
              group.productiveAgentIds.size,

            totalLoans:
              group.totalLoans,

            totalLoanAmount:
              roundMoney(group.totalLoanAmount),

            totalCommission:
              roundMoney(group.totalCommission),

            averageLoanAmount:
              group.totalLoans > 0

                ? roundMoney(
                    group.totalLoanAmount /
                    group.totalLoans
                  )

                : 0,
          }));


    // =================================================
    // RESPONSE
    // =================================================

    return {

      groupBy,

      summary: {

        totalGroups:
          rankings.length,

        totalAgents:
          allAgentIds.size,

        productiveAgents:
          allProductiveAgentIds.size,

        totalLoans:
          scans.length,

        totalLoanAmount:
          roundMoney(totalLoanAmount),

        totalCommission:
          roundMoney(totalCommission),
      },

      rankings,

      range: {

        start: start.toISOString(),

        end: end.toISOString(),
      },
    };
  };


  // =====================================================
// BOD DASHBOARD - AGENT RECRUITMENT OVERVIEW
// =====================================================

export const getBodDashboardRecruitmentOverview =
  async (
    filters: BodDashboardFilters
  ): Promise<BodDashboardRecruitmentOverviewResponse> => {

    // =================================================
    // DATE RANGE
    // =================================================

    const { start, end } =
      getDashboardRange(filters);


    // =================================================
    // LOCATION FILTER
    // =================================================

    const registrationLocationWhere =
      buildRegistrationLocationWhere(
        filters.company,
        filters.branch
      );


    // =================================================
    // FIND CANDIDATE REGISTRATIONS
    //
    // Retrieve agents with registration activity
    // during the selected period and location.
    // =================================================

    const candidateAgents =
      await prisma.agentRegistrationLog.findMany({

        where: {

          ...registrationLocationWhere,

          createdAt: {
            gte: start,
            lte: end,
          },
        },

        distinct: ["agentId"],

        select: {
          agentId: true,
        },
      });


    const candidateAgentIds =
      candidateAgents.map(
        (item) => item.agentId
      );


    // =================================================
    // FETCH REGISTRATION HISTORY
    //
    // Do not apply the location filter here.
    // An approval may have been performed elsewhere.
    //
    // Retrieve history only until the selected end date.
    // =================================================

    const registrationLogs =

      candidateAgentIds.length > 0

        ? await prisma.agentRegistrationLog.findMany({

            where: {

              agentId: {
                in: candidateAgentIds,
              },

              createdAt: {
                lte: end,
              },
            },

            orderBy: [
              {
                createdAt: "asc",
              },
              {
                id: "asc",
              },
            ],

            select: {

              id: true,

              agentId: true,

              agentLevel: true,

              action: true,

              reason: true,

              branchId: true,

              createdAt: true,

              branch: {

                select: {

                  branchCode: true,

                  companyId: true,

                  companyName: true,
                },
              },
            },
          })

        : [];


    // =================================================
    // GROUP REGISTRATION LOGS BY AGENT
    // =================================================

    type RegistrationLog =
      (typeof registrationLogs)[number];

    const registrationMap =
      new Map<string, RegistrationLog[]>();


    for (const log of registrationLogs) {

      const history =
        registrationMap.get(log.agentId) ?? [];

      history.push(log);

      registrationMap.set(
        log.agentId,
        history
      );
    }


    // =================================================
    // INITIALIZE SUMMARY
    // =================================================

    const summary:
      BodDashboardRecruitmentOverviewResponse["summary"] = {

        totalRegistrations: 0,

        totalApproved: 0,

        totalPending: 0,

        totalRejected: 0,

        automaticallyApproved: 0,

        manuallyApproved: 0,

        approvalRate: 0,
      };


    // =================================================
    // INITIALIZE REGISTRATION LIMITS
    // =================================================

    const limits = {

      l1BranchLimitReached: 0,

      l2DownlineLimitReached: 0,

      l3DownlineLimitReached: 0,
    };


    // =================================================
    // INITIALIZE TREND BUCKETS
    // =================================================

    const trend =
      createRecruitmentTrendBuckets(
        filters,
        start,
        end
      );


    // =================================================
    // INITIALIZE LEVEL DISTRIBUTION
    // =================================================

    const levelDistribution:
      DashboardRecruitmentLevelItem[] = [

        {
          level: "L1",

          registrations: 0,

          approved: 0,

          pending: 0,

          rejected: 0,
        },

        {
          level: "L2",

          registrations: 0,

          approved: 0,

          pending: 0,

          rejected: 0,
        },

        {
          level: "L3",

          registrations: 0,

          approved: 0,

          pending: 0,

          rejected: 0,
        },
      ];


    // =================================================
    // BRANCH DISTRIBUTION MAP
    // =================================================

    const branchMap =
      new Map<
        string,
        DashboardRecruitmentBranchItem
      >();


    // =================================================
    // FIND TREND BUCKET
    // =================================================

    const findTrendBucket = (
      date: Date
    ) => {

      const timestamp = date.getTime();

      return trend.find((bucket) => {

        return (

          timestamp >=
            new Date(bucket.startDate).getTime() &&

          timestamp <=
            new Date(bucket.endDate).getTime()
        );
      });
    };


    // =================================================
    // PROCESS DISTINCT REGISTRATIONS
    // =================================================

    for (const history of registrationMap.values()) {

      const initialLog = history[0];

      const latestLog =
        history[history.length - 1];


      if (!initialLog || !latestLog) {
        continue;
      }


      // ===============================================
      // INITIAL REGISTRATION MUST BELONG TO PERIOD
      // ===============================================

      if (
        initialLog.createdAt < start ||
        initialLog.createdAt > end
      ) {
        continue;
      }


      // ===============================================
      // ORIGINAL REGISTRATION LOCATION
      // ===============================================

      if (
        filters.company &&
        filters.company !== "ALL" &&
        initialLog.branch.companyId !== filters.company
      ) {
        continue;
      }

      if (
        filters.branch &&
        filters.branch !== "ALL" &&
        initialLog.branchId !== filters.branch
      ) {
        continue;
      }


      // ===============================================
      // TOTAL REGISTRATIONS
      // ===============================================

      summary.totalRegistrations += 1;


      // ===============================================
      // DETERMINE REGISTRATION OUTCOME
      // ===============================================

      const isAutomaticallyApproved =
        latestLog.action === "AUTO_APPROVED";

      const isManuallyApproved =
        latestLog.action === "MANUALLY_APPROVED";

      const isApproved =
        isAutomaticallyApproved ||
        isManuallyApproved;

      const isRejected =
        latestLog.action === "REJECTED";

      const isPending =
        latestLog.action === "PENDING_APPROVAL";


      // ===============================================
      // UPDATE SUMMARY
      // ===============================================

      if (isApproved) {

        summary.totalApproved += 1;

        if (isAutomaticallyApproved) {

          summary.automaticallyApproved += 1;
        }

        if (isManuallyApproved) {

          summary.manuallyApproved += 1;
        }
      }

      if (isRejected) {

        summary.totalRejected += 1;
      }

      if (isPending) {

        summary.totalPending += 1;
      }


      // ===============================================
      // REGISTRATION LIMITS
      //
      // Count each affected agent once per reason.
      // ===============================================

      const reasons = new Set(

        history.map(
          (log) => log.reason
        )
      );

      if (
        reasons.has(
          "L1_BRANCH_LIMIT_REACHED"
        )
      ) {
        limits.l1BranchLimitReached += 1;
      }

      if (
        reasons.has(
          "L2_DOWNLINE_LIMIT_REACHED"
        )
      ) {
        limits.l2DownlineLimitReached += 1;
      }

      if (
        reasons.has(
          "L3_DOWNLINE_LIMIT_REACHED"
        )
      ) {
        limits.l3DownlineLimitReached += 1;
      }


      // ===============================================
      // LEVEL DISTRIBUTION
      //
      // Use original registration level.
      // ===============================================

      const levelItem =
        levelDistribution.find(

          (item) =>
            item.level === initialLog.agentLevel
        );


      if (levelItem) {

        levelItem.registrations += 1;

        if (isApproved) {
          levelItem.approved += 1;
        }

        if (isPending) {
          levelItem.pending += 1;
        }

        if (isRejected) {
          levelItem.rejected += 1;
        }
      }


      // ===============================================
      // BRANCH DISTRIBUTION
      // ===============================================

      let branchItem =
        branchMap.get(
          initialLog.branchId
        );

      if (!branchItem) {

        branchItem = {

          branchCode:
            initialLog.branch.branchCode,

          branchName:
            initialLog.branch.companyName ??
            initialLog.branch.branchCode,

          registrations: 0,

          approved: 0,

          pending: 0,

          rejected: 0,
        };

        branchMap.set(
          initialLog.branchId,
          branchItem
        );
      }


      branchItem.registrations += 1;

      if (isApproved) {
        branchItem.approved += 1;
      }

      if (isPending) {
        branchItem.pending += 1;
      }

      if (isRejected) {
        branchItem.rejected += 1;
      }


      // ===============================================
      // REGISTRATION TREND
      //
      // Registration is counted on the initial date.
      // ===============================================

      const registrationBucket =
        findTrendBucket(
          initialLog.createdAt
        );

      if (registrationBucket) {

        registrationBucket.registrations += 1;
      }


      // ===============================================
      // APPROVAL / REJECTION TREND
      //
      // Outcome is counted on its actual decision date.
      // ===============================================

      const outcomeBucket =
        findTrendBucket(
          latestLog.createdAt
        );

      if (outcomeBucket) {

        if (isApproved) {

          outcomeBucket.approved += 1;
        }

        if (isRejected) {

          outcomeBucket.rejected += 1;
        }
      }
    }


    // =================================================
    // APPROVAL RATE
    // =================================================

    summary.approvalRate =
      calculateShare(

        summary.totalApproved,

        summary.totalRegistrations
      );


    // =================================================
    // SORT BRANCH DISTRIBUTION
    // =================================================

    const branchDistribution =
      Array.from(branchMap.values())

        .sort((first, second) => {

          if (
            second.registrations !==
            first.registrations
          ) {

            return (
              second.registrations -
              first.registrations
            );
          }

          return first.branchCode.localeCompare(
            second.branchCode
          );
        });


    // =================================================
    // RESPONSE
    // =================================================

    return {

      summary,

      limits,

      trend,

      levelDistribution,

      branchDistribution,

      range: {

        start: start.toISOString(),

        end: end.toISOString(),
      },
    };
  };