import { GetReleasedCreditsParams } from "@repo/shared";
import prisma from "../../../lib/prisma";


export async function getReleasedCreditsRepo(
  params: GetReleasedCreditsParams
) {
  const {
    page,
    pageSize,
    search,
    startDate,
    endDate,
  } = params;

  const where = {
    ...(search
      ? {
          agentName: {
            contains: search,
            mode: "insensitive" as const,
          },
        }
      : {}),

    ...(startDate || endDate
      ? {
          createdAt: {
            ...(startDate
              ? { gte: startDate }
              : {}),

            ...(endDate
              ? { lt: endDate }
              : {}),
          },
        }
      : {}),
  };

  const [
    releases,
    total,
    releasedCreditSummary,
  ] = await prisma.$transaction([
    prisma.agentCreditRelease.findMany({
      where,

      select: {
        id: true,
        agentId: true,
        agentName: true,
        releasedCredit: true,
        receiptImg: true,
        createdAt: true,

        processedBy: {
          select: {
            id: true,
            username: true,
          },
        },
      },

      orderBy: {
        createdAt: "desc",
      },

      skip: (page - 1) * pageSize,
      take: pageSize,
    }),

    prisma.agentCreditRelease.count({
      where,
    }),

    prisma.agentCreditRelease.aggregate({
      where,

      _sum: {
        releasedCredit: true,
      },
    }),
  ]);

  return {
    releases,
    total,

    totalReleasedCredit:
      releasedCreditSummary
        ._sum
        .releasedCredit ?? 0,
  };
}