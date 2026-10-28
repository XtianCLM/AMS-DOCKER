
import prisma from "../../lib/prisma";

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
import { getReleasedCreditsRepo } from "./repository/released-credit.repository";
import { GetReleasedCreditsQuery } from "@repo/shared";


export async function getAgentsWithCreditService() {
  const agents = await getAgentsWithCreditRepo();

  return agents.map((agent) => ({
    ...agent,
    amount: null,
  }));
}


export async function uploadCreditReleaseReceiptService(
  token: string,
  receiptImg: string
) {
  if (!receiptImg) {
    throw new Error("Receipt image is required");
  }

  const tokenHash = hashCreditReleaseToken(token);

  const release = await prisma.$transaction(async (tx) => {
    // 1. CLAIM THE TOKEN ATOMICALLY
    const claimed = await tx.creditReleaseToken.updateMany({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      data: {
        usedAt: new Date(),
      },
    });

    if (claimed.count !== 1) {
      throw new Error("QR code is invalid, expired, or already used");
    }

    // 2. RETRIEVE AUTHORIZED RELEASE
    const authorization =
      await tx.creditReleaseToken.findUniqueOrThrow({
        where: {
          tokenHash,
        },
      });

    // 3. DEDUCT CREDITS
    const deduction = await tx.agent.updateMany({
      where: {
        id: authorization.agentId,
        deletedAt: null,
        creditScore: {
          gte: authorization.releasedCredit,
        },
      },
      data: {
        creditScore: {
          decrement: authorization.releasedCredit,
        },
      },
    });

    if (deduction.count !== 1) {
      throw new Error(
        "Agent not found or insufficient available credits"
      );
    }

    // 4. GET UPDATED AGENT
    const agent = await tx.agent.findUniqueOrThrow({
      where: {
        id: authorization.agentId,
      },
      select: {
        id: true,
        fullName: true,
        creditScore: true,
      },
    });

    // 5. CREATE RELEASE HISTORY
    const creditRelease = await tx.agentCreditRelease.create({
      data: {
        agentId: agent.id,
        agentName: agent.fullName,
        releasedCredit: authorization.releasedCredit,
        receiptImg,
        processedById: authorization.processedById,
      },
    });

    // 6. CREATE LEDGER
    await tx.agentWithdrawalLedger.create({
      data: {
        agentId: agent.id,
        type: "RELEASE",
        amount: authorization.releasedCredit,
        sourceType: "WITHDRAWAL",
        sourceId: creditRelease.id,
        description: `Released ${authorization.releasedCredit} credits for ${agent.fullName}`,
      },
    });

    return {
      ...creditRelease,
      remainingCredit: agent.creditScore,
    };
  });

  // 7. EMIT AFTER TRANSACTION COMMITS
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
    console.error("Credit release socket emit failed:", error);
  }

  return release;
}



export async function createCreditReleaseTokenService(
  agentId: string,
  releasedCredit: number,
  processedById: number
) {
  if (
    !Number.isSafeInteger(releasedCredit) ||
    releasedCredit <= 0
  ) {
    throw new Error("Invalid release amount");
  }

  const agent = await prisma.agent.findFirst({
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
    throw new Error("Agent not found");
  }

  if (releasedCredit > agent.creditScore) {
    throw new Error("Insufficient available credits");
  }

  const { token, tokenHash } =
    generateCreditReleaseToken();

  const expiresAt = new Date(
    Date.now() + 10 * 60 * 1000
  );

  await prisma.creditReleaseToken.create({
    data: {
      tokenHash,
      agentId: agent.id,
      releasedCredit,
      processedById,
      expiresAt,
    },
  });

  return {
    token,
    agentName: agent.fullName,
    releasedCredit,
    expiresAt,
  };
}


export async function getCreditReleaseTokenService(
  token: string
) {
  const releaseToken =
    await prisma.creditReleaseToken.findUnique({
      where: {
        tokenHash: hashCreditReleaseToken(token),
      },
    });

  if (
    !releaseToken ||
    releaseToken.usedAt ||
    releaseToken.expiresAt <= new Date()
  ) {
    throw new Error("Invalid or expired QR code");
  }

  const agent = await prisma.agent.findUnique({
    where: {
      id: releaseToken.agentId,
    },
    select: {
      fullName: true,
    },
  });

  if (!agent) {
    throw new Error("Agent not found");
  }

  return {
    agentName: agent.fullName,
    releasedCredit: releaseToken.releasedCredit,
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