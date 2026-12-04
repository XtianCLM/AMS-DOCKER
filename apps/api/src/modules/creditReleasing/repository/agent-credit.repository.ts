import prisma from "../../../lib/prisma";

type GetAgentsWithCreditParams = {
  startDate: Date;
  endDate: Date;
};

export async function getAgentsWithCreditRepo({
  startDate,
  endDate,
}: GetAgentsWithCreditParams) {
  // ==========================================
  // 1. GROUP UNPAID DOWNLINE COMMISSIONS
  // ==========================================

  const groupedTransactions =
    await prisma.commissionTransaction.groupBy({
      by: ["receiverAgentId"],

      where: {
        commissionType: "DOWNLINE",

        paymentStatus: "UNPAID",

        createdAt: {
          gte: startDate,
          lt: endDate,
        },

        receiverAgent: {
          is: {
            deletedAt: null,
          },
        },
      },

      _sum: {
        commissionAmount: true,
      },

      _count: {
        id: true,
      },
    });

  if (groupedTransactions.length === 0) {
    return [];
  }

  // ==========================================
  // 2. FETCH AGENT INFORMATION
  // ==========================================

  const agentIds = groupedTransactions.map(
    (transaction) => transaction.receiverAgentId
  );

  const agents = await prisma.agent.findMany({
    where: {
      id: {
        in: agentIds,
      },
      deletedAt: null,
    },

    select: {
      id: true,
      agentCode: true,
      fullName: true,
      status: true,
      level: true,
      creditScore: true,
      createdAt: true,
    },
  });

  // ==========================================
  // 3. MAP UNPAID COMMISSIONS
  // ==========================================

  const transactionMap = new Map(
    groupedTransactions.map((transaction) => [
      transaction.receiverAgentId,
      {
        releasableCredit: Number(
          transaction._sum.commissionAmount ?? 0
        ),

        transactionCount: transaction._count.id,
      },
    ])
  );

  // ==========================================
  // 4. RETURN AGENTS WITH RELEASABLE CREDIT
  // ==========================================

  return agents
    .map((agent) => {
      const transaction = transactionMap.get(agent.id);

      return {
        ...agent,

        releasableCredit:
          transaction?.releasableCredit ?? 0,

        transactionCount:
          transaction?.transactionCount ?? 0,
      };
    })
    .filter((agent) => agent.releasableCredit > 0)
    .sort(
      (a, b) => b.releasableCredit - a.releasableCredit
    );
}