import prisma from "../../../lib/prisma";


type CreateCreditReleaseData = {
  agentId: string;
  agentName: string;
  releasedCredit: number;
  receiptImg: string;
  processedById: number;
};

export async function findAgentForCreditRelease(
  agentId: string
) {
  return prisma.agent.findUnique({
    where: { id: agentId },
    select: {
      id: true,
      fullName: true,
      creditScore: true,
      status: true,
    },
  });
}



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