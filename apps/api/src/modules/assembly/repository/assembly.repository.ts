import { AgentStatus } from "../../../../generated/prisma";
import prisma from "../../../lib/prisma";

import type {
  AssemblyRecipientFilter,
} from "@repo/shared";

// ==========================================
// FIND SELECTED BRANCH
// ==========================================

export async function findAssemblyBranchRepo(
  branchId: string
) {
  return prisma.branch.findFirst({
    where: {
      branchCode: branchId,
      deletedAt: null,
    },

    select: {
      branchCode: true,
      companyName: true,
      location: true,
    },
  });
}

// ==========================================
// FETCH ELIGIBLE AGENTS
// ==========================================

const eligibleAgents = [
    AgentStatus.ACTIVE,
    AgentStatus.EXPIRED,
    AgentStatus.PROBATION,
  ];

export async function getAssemblyAgentsRepo(
  filters: AssemblyRecipientFilter
) {
  return prisma.agent.findMany({
    where: {
      deletedAt: null,

       status: {
            in: eligibleAgents,
        },

      ...(filters.recipientScope === "BRANCH"
        ? {
            branches: {
              some: {
                branchId: filters.branchId,

                isActive: true,

                branch: {
                  deletedAt: null,
                },
              },
            },
          }
        : {}),
    },

    select: {
      id: true,
      agentCode: true,
      fullName: true,
      telephone: true,
      SecondaryTel: true,
      level: true,
    },

    orderBy: {
      fullName: "asc",
    },
  });
}