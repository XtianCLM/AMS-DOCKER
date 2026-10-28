import prisma from "../../../lib/prisma";


export async function getAgentsWithCreditRepo() {
  return prisma.agent.findMany({
    where: {
      creditScore: {
        gt: 0,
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
    orderBy: {
      creditScore: "desc",
    },
  });
}


type CreateCreditReleaseData = {
  agentId: string;
  agentName: string;
  releasedCredit: number;
  receiptImg: string;
  processedById: number;
};

export async function createCreditReleaseRepo(
  data: CreateCreditReleaseData
) {
  return prisma.agentCreditRelease.create({
    data: {
      agentName: data.agentName,
      releasedCredit: data.releasedCredit,
      receiptImg: data.receiptImg,

      agent: {
        connect: {
          id: data.agentId,
        },
      },

      processedBy: {
        connect: {
          id: data.processedById,
        },
      },
    },
  });
}