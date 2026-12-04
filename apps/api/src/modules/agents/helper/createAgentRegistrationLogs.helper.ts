import {
  AgentLevel,
  AgentStatus,
  AgentRegistrationAction,
  AgentRegistrationReason,
} from "../../../../generated/prisma";

import prisma from "../../../lib/prisma";

interface CreateAgentRegistrationLogParams {
  agentId: string;

  branchId: string;

  agentLevel: AgentLevel;

  action: AgentRegistrationAction;

  reason: AgentRegistrationReason;

  description: string;

  previousStatus?: AgentStatus | null;

  newStatus: AgentStatus;

  // L1 branch limit
  l1AgentCount?: number | null;

  l1AgentLimit?: number | null;

  // L2 and L3 downline limit
  downlineCount?: number | null;

  downlineLimit?: number | null;

  parentAgentId?: string | null;

  performedById?: number | null;
}

type PrismaTransactionClient = Parameters<
  Parameters<typeof prisma.$transaction>[0]
>[0];

export const createAgentRegistrationLog = async (
  tx: PrismaTransactionClient,
  data: CreateAgentRegistrationLogParams
) => {
  return tx.agentRegistrationLog.create({
    data: {
      agentId:
        data.agentId,

      branchId:
        data.branchId,

      agentLevel:
        data.agentLevel,

      action:
        data.action,

      reason:
        data.reason,

      description:
        data.description,

      previousStatus:
        data.previousStatus ?? null,

      newStatus:
        data.newStatus,

      l1AgentCount:
        data.l1AgentCount ?? null,

      l1AgentLimit:
        data.l1AgentLimit ?? null,

      downlineCount:
        data.downlineCount ?? null,

      downlineLimit:
        data.downlineLimit ?? null,

      parentAgentId:
        data.parentAgentId ?? null,

      performedById:
        data.performedById ?? null,
    },
  });
};