
import prisma from "../../lib/prisma";
import { Prisma } from "../../../generated/prisma";

import {
  getAgentsWithCreditRepo,
} from "./repository/agent-credit.repository";

import {
  emitAgentCreditReleased,
} from "../../socket/socketEmitter";

import {
  generateCreditReleaseToken,
  hashCreditReleaseToken,
} from "./creditReleaseToken";
import { getReleasedCreditLedgerRepo, getReleasedCreditsRepo } from "./repository/released-credit.repository";
import { CreateCreditReleaseTokenPayload, GetAgentsWithCreditParams, GetReleasedCreditsQuery } from "@repo/shared";



export async function getAgentsWithCreditService({
  startDate,
  endDate,
}: GetAgentsWithCreditParams) {
  // ==========================================
  // 1. CONVERT DATE RANGE TO PHILIPPINE TIME
  // ==========================================

  const rangeStart = new Date(
    `${startDate}T00:00:00+08:00`
  );

  const rangeEnd = new Date(
    `${endDate}T00:00:00+08:00`
  );

  // Include the entire selected end date.
  rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 1);

  // ==========================================
  // 2. FETCH AGENTS WITH UNPAID COMMISSIONS
  // ==========================================

  const agents = await getAgentsWithCreditRepo({
    startDate: rangeStart,
    endDate: rangeEnd,
  });

  return agents.map((agent) => ({
    ...agent,
    creditScore: Number(agent.creditScore),
    amount: null,
  }));
}

export async function uploadCreditReleaseReceiptService(
  token: string,
  receiptImg: string
) {
  if (!receiptImg) {
    throw new Error("Receipt image is required.");
  }

  const tokenHash = hashCreditReleaseToken(token);

  const release = await prisma.$transaction(
    async (tx) => {
      const now = new Date();

      // ==========================================
      // 1. CLAIM THE TOKEN ATOMICALLY
      // ==========================================

      const claimed =
        await tx.creditReleaseToken.updateMany({
          where: {
            tokenHash,

            usedAt: null,

            expiresAt: {
              gt: now,
            },
          },

          data: {
            usedAt: now,
          },
        });

      if (claimed.count !== 1) {
        throw new Error(
          "QR code is invalid, expired, or already used."
        );
      }

      // ==========================================
      // 2. RETRIEVE AUTHORIZED RELEASE
      // ==========================================

      const authorization =
        await tx.creditReleaseToken.findUniqueOrThrow({
          where: {
            tokenHash,
          },
        });

      if (
        !authorization.startDate ||
        !authorization.endDate ||
        authorization.transactionIds.length === 0
      ) {
        throw new Error(
          "Invalid release authorization. Please generate a new QR code."
        );
      }

      // ==========================================
      // 3. RETRIEVE AUTHORIZED TRANSACTIONS
      // ==========================================

      const transactionWhere = {
        id: {
          in: authorization.transactionIds,
        },

        receiverAgentId: authorization.agentId,

        commissionType: "DOWNLINE" as const,

        paymentStatus: "UNPAID" as const,

        creditReleaseId: null,

        createdAt: {
          gte: authorization.startDate,
          lt: authorization.endDate,
        },
      };

      const transactions =
        await tx.commissionTransaction.findMany({
          where: transactionWhere,

          select: {
            id: true,
            commissionAmount: true,
          },
        });

      if (
        transactions.length !==
        authorization.transactionIds.length
      ) {
        throw new Error(
          "Some authorized commissions are no longer available for release."
        );
      }

      // ==========================================
      // 4. RECALCULATE EXACT RELEASE AMOUNT
      // ==========================================

      const totalReleaseAmount =
        transactions.reduce(
          (total, transaction) =>
            total.plus(
              transaction.commissionAmount
            ),

          new Prisma.Decimal(0)
        );

      if (
        totalReleaseAmount.lte(0) ||
        !totalReleaseAmount.equals(
          authorization.releasedCredit
        )
      ) {
        throw new Error(
          "The authorized release amount has changed. Please generate a new QR code."
        );
      }

      const releasedCredit = Number(
        totalReleaseAmount
      );

      // ==========================================
      // 5. RETRIEVE AGENT
      // ==========================================

      const agent = await tx.agent.findFirst({
        where: {
          id: authorization.agentId,
          deletedAt: null,
        },

        select: {
          id: true,
          fullName: true,
          creditScore: true,
        },
      });

      if (!agent) {
        throw new Error("Agent not found.");
      }

      const availableCredit =
        new Prisma.Decimal(agent.creditScore);

      if (
        totalReleaseAmount.gt(availableCredit)
      ) {
        throw new Error(
          "Insufficient available credits."
        );
      }

      // ==========================================
      // 6. CREATE RELEASE HISTORY
      // ==========================================

      const creditRelease =
        await tx.agentCreditRelease.create({
          data: {
            agentId: agent.id,

            agentName: agent.fullName,

            releasedCredit: totalReleaseAmount,

            receiptImg,

            processedById:
              authorization.processedById,

            startDate: authorization.startDate,

            endDate: authorization.endDate,
          },
        });

      // ==========================================
      // 7. MARK COMMISSION TRANSACTIONS AS PAID
      // ==========================================

      const paidTransactions =
        await tx.commissionTransaction.updateMany({
          where: transactionWhere,

          data: {
            paymentStatus: "PAID",

            paidAt: now,

            creditReleaseId: creditRelease.id,
          },
        });

      if (
        paidTransactions.count !==
        authorization.transactionIds.length
      ) {
        throw new Error(
          "Some commission transactions have already been released. Please generate a new QR code."
        );
      }

      // ==========================================
      // 8. DEDUCT AGENT CREDITS
      // ==========================================

      const deduction =
        await tx.agent.updateMany({
          where: {
            id: agent.id,

            deletedAt: null,

            creditScore: {
              gte: releasedCredit,
            },
          },

          data: {
            creditScore: {
              decrement: releasedCredit,
            },
          },
        });

      if (deduction.count !== 1) {
        throw new Error(
          "Agent not found or insufficient available credits."
        );
      }

      // ==========================================
      // 9. CREATE WITHDRAWAL LEDGER
      // ==========================================

      await tx.agentWithdrawalLedger.create({
        data: {
          agentId: agent.id,

          type: "DEBIT",

          amount: totalReleaseAmount,

          sourceType: "WITHDRAWAL",

          sourceId: creditRelease.id,

          description:
            `Released ${releasedCredit} credits ` +
            `from ${paidTransactions.count} commission ` +
            `transactions for ${agent.fullName}`,
        },
      });

      // ==========================================
      // 10. RETRIEVE UPDATED AGENT BALANCE
      // ==========================================

      const updatedAgent =
        await tx.agent.findUniqueOrThrow({
          where: {
            id: agent.id,
          },

          select: {
            creditScore: true,
          },
        });

      // ==========================================
      // 11. NORMALIZE RESPONSE
      // ==========================================

      return {
        ...creditRelease,

        releasedCredit: Number(
          creditRelease.releasedCredit
        ),

        remainingCredit: Number(
          updatedAgent.creditScore
        ),
      };
    },

    {
      isolationLevel:
        Prisma.TransactionIsolationLevel.Serializable,
    }
  );

  // ==========================================
  // 12. EMIT AFTER TRANSACTION COMMITS
  // ==========================================

  try {
    emitAgentCreditReleased({
      releaseId: release.id,

      agentId: release.agentId,

      agentName: release.agentName,

      releasedCredit: release.releasedCredit,

      remainingCredit: release.remainingCredit,

      processedById: release.processedById,

      createdAt: release.createdAt.toISOString(),
    });
  } catch (error) {
    console.error(
      "Credit release socket emit failed:",
      error
    );
  }

  return release;
}


export async function createCreditReleaseTokenService(
  {
    agentId,
    releasedCredit,
    startDate,
    endDate,
  }: CreateCreditReleaseTokenPayload,
  processedById: number
) {
  // ==========================================
  // 1. VALIDATE RELEASE AMOUNT
  // ==========================================

  if (
    !Number.isFinite(releasedCredit) ||
    releasedCredit <= 0 ||
    releasedCredit > 9999999999.99 ||
    !/^\d+(\.\d{1,2})?$/.test(
      String(releasedCredit)
    )
  ) {
    throw new Error("Invalid release amount.");
  }

  const requestedAmount = new Prisma.Decimal(
    releasedCredit
  );

  // ==========================================
  // 2. CONVERT DATE RANGE TO PHILIPPINE TIME
  // ==========================================

  const rangeStart = new Date(
    `${startDate}T00:00:00+08:00`
  );

  const rangeEnd = new Date(
    `${endDate}T00:00:00+08:00`
  );

  if (
    Number.isNaN(rangeStart.getTime()) ||
    Number.isNaN(rangeEnd.getTime()) ||
    rangeStart > rangeEnd
  ) {
    throw new Error("Invalid date range.");
  }

  // Include the entire selected end date.
  rangeEnd.setUTCDate(
    rangeEnd.getUTCDate() + 1
  );

  // ==========================================
  // 3. GENERATE SECURE TOKEN
  // ==========================================

  const { token, tokenHash } =
    generateCreditReleaseToken();

  const expiresAt = new Date(
    Date.now() + 10 * 60 * 1000
  );

  // ==========================================
  // 4. CREATE RELEASE AUTHORIZATION
  // ==========================================

  const authorization = await prisma.$transaction(
    async (tx) => {
      // ======================================
      // 4.1 FIND AGENT
      // ======================================

      const agent = await tx.agent.findFirst({
        where: {
          id: agentId,
          deletedAt: null,
        },

        select: {
          id: true,
          fullName: true,
          creditScore: true,
        },
      });

      if (!agent) {
        throw new Error("Agent not found.");
      }

      // ======================================
      // 4.2 FETCH UNPAID COMMISSIONS
      // ======================================

      const transactions =
        await tx.commissionTransaction.findMany({
          where: {
            receiverAgentId: agent.id,

            commissionType: "DOWNLINE",

            paymentStatus: "UNPAID",

            creditReleaseId: null,

            createdAt: {
              gte: rangeStart,
              lt: rangeEnd,
            },
          },

          select: {
            id: true,
            commissionAmount: true,
          },

          orderBy: {
            createdAt: "asc",
          },
        });

      if (transactions.length === 0) {
        throw new Error(
          "No unpaid commissions found within the selected period."
        );
      }

      // ======================================
      // 4.3 CALCULATE TOTAL RELEASABLE CREDIT
      // ======================================

      const totalReleaseAmount =
        transactions.reduce(
          (total, transaction) =>
            total.plus(
              transaction.commissionAmount
            ),

          new Prisma.Decimal(0)
        );

      if (totalReleaseAmount.lte(0)) {
        throw new Error(
          "No releasable credits available."
        );
      }

      // ======================================
      // 4.4 VALIDATE REQUESTED AMOUNT
      // ======================================

      if (
        !totalReleaseAmount.equals(
          requestedAmount
        )
      ) {
        throw new Error(
          "The releasable credit has changed. Please refresh and try again."
        );
      }

      // ======================================
      // 4.5 VALIDATE AVAILABLE CREDIT
      // ======================================

      const availableCredit =
        new Prisma.Decimal(agent.creditScore);

      if (
        totalReleaseAmount.gt(availableCredit)
      ) {
        throw new Error(
          "Insufficient available credits."
        );
      }

      // ======================================
      // 4.6 COLLECT TRANSACTION IDS
      // ======================================

      const transactionIds =
        transactions.map(
          (transaction) => transaction.id
        );

      // ======================================
      // 4.7 STORE RELEASE TOKEN
      // ======================================

      await tx.creditReleaseToken.create({
        data: {
          tokenHash,

          agentId: agent.id,

          releasedCredit: totalReleaseAmount,

          processedById,

          startDate: rangeStart,

          endDate: rangeEnd,

          transactionIds,

          expiresAt,
        },
      });

      return {
        agentName: agent.fullName,

        releasedCredit: Number(
          totalReleaseAmount
        ),
      };
    }
  );

  // ==========================================
  // 5. RETURN RELEASE TOKEN
  // ==========================================

  return {
    token,

    agentName: authorization.agentName,

    releasedCredit:
      authorization.releasedCredit,

    expiresAt,
  };
}

export async function getCreditReleaseTokenService(
  token: string
) {
  // ==========================================
  // 1. RETRIEVE RELEASE TOKEN
  // ==========================================

  const releaseToken =
    await prisma.creditReleaseToken.findUnique({
      where: {
        tokenHash: hashCreditReleaseToken(token),
      },
    });

  // ==========================================
  // 2. VALIDATE TOKEN
  // ==========================================

  if (
    !releaseToken ||
    releaseToken.usedAt ||
    releaseToken.expiresAt <= new Date()
  ) {
    throw new Error("Invalid or expired QR code.");
  }

  // Reject old tokens created before
  // transaction-based credit releasing.

  if (
    !releaseToken.startDate ||
    !releaseToken.endDate ||
    releaseToken.transactionIds.length === 0
  ) {
    throw new Error(
      "Invalid release authorization. Please generate a new QR code."
    );
  }

  // ==========================================
  // 3. RETRIEVE AGENT
  // ==========================================

  const agent = await prisma.agent.findFirst({
    where: {
      id: releaseToken.agentId,
      deletedAt: null,
    },

    select: {
      id: true,
      fullName: true,
      creditScore: true,
    },
  });

  if (!agent) {
    throw new Error("Agent not found.");
  }

  // ==========================================
  // 4. VALIDATE AUTHORIZED TRANSACTIONS
  // ==========================================

  const transactions =
    await prisma.commissionTransaction.findMany({
      where: {
        id: {
          in: releaseToken.transactionIds,
        },

        receiverAgentId: agent.id,

        commissionType: "DOWNLINE",

        paymentStatus: "UNPAID",

        creditReleaseId: null,

        createdAt: {
          gte: releaseToken.startDate,
          lt: releaseToken.endDate,
        },
      },

      select: {
        id: true,
        commissionAmount: true,
      },
    });

  if (
    transactions.length !==
    releaseToken.transactionIds.length
  ) {
    throw new Error(
      "Some authorized commissions are no longer available for release. Please generate a new QR code."
    );
  }

  // ==========================================
  // 5. RECALCULATE AUTHORIZED AMOUNT
  // ==========================================

  const totalReleaseAmount =
    transactions.reduce(
      (total, transaction) =>
        total.plus(transaction.commissionAmount),

      new Prisma.Decimal(0)
    );

  if (
    totalReleaseAmount.lte(0) ||
    !totalReleaseAmount.equals(
      releaseToken.releasedCredit
    )
  ) {
    throw new Error(
      "The authorized release amount has changed. Please generate a new QR code."
    );
  }

  // ==========================================
  // 6. VALIDATE AVAILABLE CREDIT
  // ==========================================

  const availableCredit =
    new Prisma.Decimal(agent.creditScore);

  if (
    totalReleaseAmount.gt(availableCredit)
  ) {
    throw new Error(
      "Insufficient available credits."
    );
  }

  // ==========================================
  // 7. RETURN RELEASE INFORMATION
  // ==========================================

  return {
    agentName: agent.fullName,

    releasedCredit: Number(
      releaseToken.releasedCredit
    ),

    expiresAt: releaseToken.expiresAt,
  };
}


export async function getReleasedCreditsService(
  query: GetReleasedCreditsQuery
) {
  const page = Math.max(
    Number(query.page) || 1,
    1
  );

  const pageSize = Math.min(
    Math.max(Number(query.pageSize) || 10, 1),
    100
  );

  const startDate = query.startDate
    ? new Date(query.startDate)
    : undefined;

  const endDate = query.endDate
    ? new Date(query.endDate)
    : undefined;

  if (
    startDate &&
    Number.isNaN(startDate.getTime())
  ) {
    throw new Error("Invalid start date.");
  }

  if (
    endDate &&
    Number.isNaN(endDate.getTime())
  ) {
    throw new Error("Invalid end date.");
  }

  if (
    startDate &&
    endDate &&
    endDate <= startDate
  ) {
    throw new Error(
      "End date must be after start date."
    );
  }

  const result =
    await getReleasedCreditsRepo({
      page,
      pageSize,
      search: query.search?.trim(),
      startDate,
      endDate,
    });

  return {
    data: result.releases.map((release) => ({
      ...release,
      releasedCredit: Number(
        release.releasedCredit
      ),
    })),

    pagination: {
      page,
      pageSize,
      total: result.total,
      totalPages: Math.ceil(
        result.total / pageSize
      ),
    },

    summary: {
      totalReleasedCredit: Number(
        result.totalReleasedCredit
      ),
    },
  };
}


export async function getReleasedCreditLedgerService(
  releaseId: string
) {
  const release =
    await getReleasedCreditLedgerRepo(releaseId);

  if (!release) {
    throw new Error("Credit release not found.");
  }

  const transactions =
    release.commissionTransactions.map(
      (transaction) => ({
        ...transaction,

        saleAmount: Number(
          transaction.saleAmount
        ),

        commissionAmount: Number(
          transaction.commissionAmount
        ),
      })
    );

  const totalCommission =
    release.commissionTransactions.reduce(
      (total, transaction) =>
        total.plus(transaction.commissionAmount),
      new Prisma.Decimal(0)
    );

  return {
    id: release.id,
    agentId: release.agentId,
    agentName: release.agentName,

    releasedCredit: Number(
      release.releasedCredit
    ),

    startDate: release.startDate,
    endDate: release.endDate,
    createdAt: release.createdAt,

    transactions,

    summary: {
      transactionCount: transactions.length,

      totalCommission: Number(totalCommission),
    },
  };
}