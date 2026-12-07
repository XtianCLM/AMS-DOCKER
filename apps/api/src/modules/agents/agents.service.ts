import prisma from "../../lib/prisma";


import {
  generateTemporaryPassword
} from "./utils/agents.temppass"

import bcrypt from "bcryptjs";
import { AgentLevel, AgentRegistrationReason, AgentStatus,NotificationType, RecoPromotionStatus } from "../../../generated/prisma";
import { sendAgentApprovalEmail } from "./utils/email.service";

import {
  emitAdminPendingRegistration,
  emitAdminPromotionRecommendation,
  emitAdminReactivationApproval,
  emitUplineReactivationApproval,
} from "../../socket/socketEmitter";
import { formatDateForResponse, normalizeNullableString, parseAgentGender, parseNullableDate, validateAgentLevelChange } from "./helper/agent.helper";
import { sendSmsToGateway } from "../../services/sms/sms.services";
import { AppError } from "../../middleware/appError.middleware";
import { AgentEditDetails, CheckUniqueInfoParams, CheckUniqueInfoResponse, GetMasterlistParams, GetPendingAgentParams, GetRemainingSalesResponse, GetTransactionParams, ListParams, PromotionPayload, RegisterAgentApiPayload, TransactionHistParams, UpdateAdminAccSchema, UpdateAgentAccSchema, UpdateAgentDetailsPayload } from "@repo/shared";
import { sendAgentActivationNotifications } from "./helper/sendAgentActivationNotification.helper";
import { activateRegisteredAgent } from "./helper/activateRegisteredAgent.helper";
import { createAgentRegistrationLog } from "./helper/createAgentRegistrationLogs.helper";






export const getUniqueInfo = async (
  params: CheckUniqueInfoParams
): Promise<CheckUniqueInfoResponse> => {

  const {
    username,
    email,
    telephone,
  } = params;

  const conditions = [];

  if (username) {
    conditions.push({
      username: {
        equals: username,
        mode: "insensitive" as const,
      },
    });
  }

  if (email) {
    conditions.push({
      email: {
        equals: email,
        mode: "insensitive" as const,
      },
    });
  }

  if (telephone) {
    conditions.push({
      telephone: {
        equals: telephone,
      },
    });
  }

  const existingAgent =
    await prisma.agent.findFirst({
      where: {
        OR: conditions,
      },

      select: {
        username: true,
        email: true,
        telephone: true,
      },
    });

  return {
    usernameExists:
      existingAgent?.username?.toLowerCase() ===
      username?.toLowerCase(),

    emailExists:
      existingAgent?.email?.toLowerCase() ===
      email?.toLowerCase(),

    telephoneExists:
      existingAgent?.telephone ===
      telephone,
  };
};

export const searchAgentsReactivate = async (
  search?: string
) => {
if (!search?.trim()) {
    return [];
  }

  const agents = await prisma.agent.findMany({
    where: {
      fullName: {
        contains: search.trim(),
        mode: "insensitive",
      },

      deletedAt: null,

      status: {
        notIn: [
          "PENDING",
          "REJECTED",
          "ACTIVE",
          "PROBATION",
        ],
      },
    },

    orderBy: {
      fullName: "asc",
    },

    take: 10,
  });

  return agents;
};


export const searchAgents = async (
  search?: string,
) => {
  if (!search?.trim()) {
    return [];
  }

  const agents = await prisma.agent.findMany({
    where: {
      fullName: {
        contains: search.trim(),
        mode: "insensitive",
      },

      deletedAt: null,

      level: {
        in: ["L1", "L2"],
      },

      status: {
        notIn: [
          "PENDING",
          "REJECTED",
          "DROPPED",
          "SUSPENDED",
        ],
      },
    },

    orderBy: {
      fullName: "asc",
    },

    take: 10,
  });

  return agents;
};

export const searchBranchs = async (
  search?: string
) => {

  if (!search) {
    return [];
  }

  const branches =
    await prisma.branch.findMany({

      where: {
        companyName: {
          contains: search,
          mode: "insensitive",
        },

        deletedAt: null,
      },

      take: 10,
    });

  return branches.map((branch) => {

    return {

      branchCode:
        branch.branchCode,

      companyName:
        branch.companyName,

    };
  });
};




// export const registerAgent = async (
//   payload: RegisterAgentApiPayload,
//   profilePhotoPath: string,
//   governmentIdPath: string
// ) => {
//   const agentCode =
//     payload.agentQrCode?.trim();

//   if (!agentCode) {
//     throw new Error(
//       "Agent QR code is required."
//     );
//   }

//   const username =
//     payload.username.trim();

//   if (!username) {
//     throw new Error(
//       "Username is required."
//     );
//   }

//   const now = new Date();

//   const isGracePeriod =
//     now.getDate() > 12;

//   return prisma.$transaction(
//     async (tx) => {
//       const branch =
//         await tx.branch.findUnique({
//           where: {
//             branchCode:
//               payload.branchCode,
//           },
//           select: {
//             branchCode: true,
//           },
//         });

//       if (!branch) {
//         throw new Error(
//           "Selected branch does not exist."
//         );
//       }


//       const [
//         existingUsername,
//         existingQR,
//       ] = await Promise.all([
//         tx.agent.findUnique({
//           where: {
//             username,
//           },
//           select: {
//             id: true,
//           },
//         }),

//         tx.agent.findUnique({
//           where: {
//             agentCode,
//           },
//           select: {
//             id: true,
//           },
//         }),
//       ]);

//       if (existingUsername) {
//         throw new Error(
//           "Username already exists."
//         );
//       }

//       if (existingQR) {
//         throw new Error(
//           "QR Code already exists. Please generate again."
//         );
//       }

//       // if (
//       //   payload.selectedAgentLevel ===
//       //   AgentLevel.L1
//       // ) {
//       //   const l1AgentCount =
//       //     await tx.agentBranch.count({
//       //       where: {
//       //         branchId: branch.branchCode,

//       //         agent: {
//       //           level:
//       //             AgentLevel.L1,

//       //           status: {
//       //             in: [
//       //               AgentStatus.PENDING,
//       //               AgentStatus.ACTIVE,
//       //               AgentStatus.EXPIRED,
//       //             ],
//       //           },
//       //         },
//       //       },
//       //     });

//       //   if (l1AgentCount >= 5) {
//       //       throw new AppError(
//       //         "This branch has already reached the maximum limit of 10 L1 agents.",
//       //         409
//       //       );
//       //   }
//       // }

//   const agent =
//     await tx.agent.create({
//       data: {
//         agentCode,

//         profilePicture:
//           profilePhotoPath,

//         governmentId:
//           governmentIdPath,

//         username,

//         fullName:
//           payload.agentName
//             .trim()
//             .toLowerCase()
//             .replace(
//               /\b\w/g,
//               (character) =>
//                 character.toUpperCase()
//             ),

//         gender:
//           payload.agentGender,

//         birthDate:
//           payload.dateBirth,

//         address:
//           payload.agentAdd,

//         email:
//           payload.email,

//         telephone:
//           payload.agentTel,

//         SecondaryTel:
//           payload.agentSecTel,

//         status:
//           AgentStatus.PENDING,

//         level:
//           payload.selectedAgentLevel as AgentLevel,

//         parentAgentId:
//           payload.parentAgentId ||
//           null,
//       },
//     });

//       await Promise.all([
//         tx.agentBranch.create({
//           data: {
//             agentId: agent.id,
//             branchId: branch.branchCode,
//           },
//         }),

//         tx.agentNotification.create({
//           data: {
//             agentId: agent.id,

//             type:
//               NotificationType.AGENT_REGISTRATION,

//             title:
//               "NEW AGENT",

//             message:
//               isGracePeriod
//                 ? "You're now registered as an agent. Your account is currently under grace period. Your first active maintenance cycle will start next month."
//                 : "You're now registered as an agent. Your maintenance cycle is now active for this month.",
//           },
//         }),
//       ]);

//       return {
//         agent,
//         branch: {
//           id: branch.branchCode,
//           branchCode:
//             branch.branchCode,
//         },
//       };
//     }
//   );
// };

export const registerAgent = async (
  payload: RegisterAgentApiPayload,
  profilePhotoPath: string,
  governmentIdPath: string,
  performedById?: number
) => {
  // ==========================================
  // 1. VALIDATE REGISTRATION DETAILS
  // ==========================================

  const agentCode =
    payload.agentQrCode?.trim();

  if (!agentCode) {
    throw new Error(
      "Agent QR code is required."
    );
  }

  const username =
    payload.username.trim();

  if (!username) {
    throw new Error(
      "Username is required."
    );
  }

  const agentLevel =
    payload.selectedAgentLevel as AgentLevel;

  if (
    !Object.values(AgentLevel).includes(
      agentLevel
    )
  ) {
    throw new Error(
      "Invalid agent level."
    );
  }

  const parentAgentId =
    payload.parentAgentId?.trim() || null;

  const now = new Date();

  // ==========================================
  // REGISTRATION LIMIT CONFIGURATION
  // ==========================================

  const MAX_L1_AGENTS = 10;

  const MAX_L2_DOWNLINES = 10;

  const MAX_L3_DOWNLINES = 10;

  // ==========================================
  // COUNTABLE AGENT STATUSES
  // ==========================================

  const countableStatuses = [
    AgentStatus.ACTIVE,
    AgentStatus.EXPIRED,
    AgentStatus.PROBATION,
    AgentStatus.PENDING,
  ];

  // ==========================================
  // 2. GENERATE TEMPORARY PASSWORD
  // ==========================================

  const temporaryPassword =
    generateTemporaryPassword(8);

  const hashedPassword =
    await bcrypt.hash(
      temporaryPassword,
      10
    );

  // ==========================================
  // 3. DATABASE TRANSACTION
  // ==========================================

  const result = await prisma.$transaction(
    async (tx) => {
      // ======================================
      // 4. VALIDATE BRANCH
      // ======================================

      const branch =
        await tx.branch.findUnique({
          where: {
            branchCode: payload.branchCode,
          },

          select: {
            branchCode: true,
          },
        });

      if (!branch) {
        throw new Error(
          "Selected branch does not exist."
        );
      }

      // ======================================
      // 5. CHECK DUPLICATE USERNAME AND QR
      // ======================================

      const [
        existingUsername,
        existingQR,
      ] = await Promise.all([
        tx.agent.findUnique({
          where: {
            username,
          },

          select: {
            id: true,
          },
        }),

        tx.agent.findUnique({
          where: {
            agentCode,
          },

          select: {
            id: true,
          },
        }),
      ]);

      if (existingUsername) {
        throw new Error(
          "Username already exists."
        );
      }

      if (existingQR) {
        throw new Error(
          "QR Code already exists. Please generate again."
        );
      }

      // ======================================
      // 6. INITIALIZE REGISTRATION VARIABLES
      // ======================================

      let requiresApproval = false;

      let l1AgentCount: number | null = null;

      let l1AgentLimit: number | null = null;

      let downlineCount: number | null = null;

      let downlineLimit: number | null = null;

      let registrationReason: AgentRegistrationReason;

      let registrationDescription: string;

      // ======================================
      // 7. L1 REGISTRATION - BRANCH LIMIT
      // ======================================

      if (agentLevel === AgentLevel.L1) {
        l1AgentLimit = MAX_L1_AGENTS;

        // ------------------------------------
        // COUNT EXISTING L1 AGENTS IN BRANCH
        // ------------------------------------

        l1AgentCount =
          await tx.agentBranch.count({
            where: {
              branchId: branch.branchCode,

              agent: {
                level: AgentLevel.L1,

                status: {
                  in: countableStatuses,
                },
              },
            },
          });

        // ------------------------------------
        // CHECK BRANCH LIMIT
        // ------------------------------------

        requiresApproval =
          l1AgentCount >= l1AgentLimit;

        // ------------------------------------
        // DETERMINE REGISTRATION REASON
        // ------------------------------------

        registrationReason = requiresApproval
          ? AgentRegistrationReason.L1_BRANCH_LIMIT_REACHED
          : AgentRegistrationReason.WITHIN_BRANCH_LIMIT;

        // ------------------------------------
        // GENERATE REGISTRATION DESCRIPTION
        // ------------------------------------

        registrationDescription =
          requiresApproval
            ? `Branch ${branch.branchCode} already has ${l1AgentCount} existing L1 agents. The automatic approval limit is ${l1AgentLimit}. Administrator approval is required.`
            : `Branch ${branch.branchCode} has ${l1AgentCount} existing L1 agents. This registration is within the automatic approval limit of ${l1AgentLimit}.`;
      }

      // ======================================
      // 8. L2 AND L3 - DOWNLINE LIMIT
      // ======================================

      else {
        // ------------------------------------
        // PARENT AGENT IS REQUIRED
        // ------------------------------------

        if (!parentAgentId) {
          throw new Error(
            "Parent agent is required for L2 and L3 registrations."
          );
        }

        // ------------------------------------
        // DETERMINE EXPECTED PARENT LEVEL
        // ------------------------------------

        const expectedParentLevel =
          agentLevel === AgentLevel.L2
            ? AgentLevel.L1
            : AgentLevel.L2;

        // ------------------------------------
        // RETRIEVE PARENT AGENT
        // ------------------------------------

        const parentAgent =
          await tx.agent.findUnique({
            where: {
              id: parentAgentId,
            },

            select: {
              id: true,

              agentCode: true,

              fullName: true,

              level: true,
            },
          });

        if (!parentAgent) {
          throw new Error(
            "Selected parent agent does not exist."
          );
        }

        // ------------------------------------
        // VALIDATE PARENT AGENT LEVEL
        // ------------------------------------

        if (
          parentAgent.level !==
          expectedParentLevel
        ) {
          throw new Error(
            `${agentLevel} agents must be registered under a ${expectedParentLevel} parent agent.`
          );
        }

        // ------------------------------------
        // DETERMINE DOWNLINE LIMIT
        // ------------------------------------

        downlineLimit =
          agentLevel === AgentLevel.L2
            ? MAX_L2_DOWNLINES
            : MAX_L3_DOWNLINES;

        // ------------------------------------
        // COUNT DIRECT DOWNLINES
        // ------------------------------------

        downlineCount =
          await tx.agent.count({
            where: {
              parentAgentId:
                parentAgent.id,

              level: agentLevel,

              status: {
                in: countableStatuses,
              },
            },
          });

        // ------------------------------------
        // CHECK DOWNLINE LIMIT
        // ------------------------------------

        requiresApproval =
          downlineCount >= downlineLimit;

        // ------------------------------------
        // DETERMINE REGISTRATION REASON
        // ------------------------------------

        if (requiresApproval) {
          registrationReason =
            agentLevel === AgentLevel.L2
              ? AgentRegistrationReason.L2_DOWNLINE_LIMIT_REACHED
              : AgentRegistrationReason.L3_DOWNLINE_LIMIT_REACHED;
        } else {
          registrationReason =
            AgentRegistrationReason.WITHIN_DOWNLINE_LIMIT;
        }

        // ------------------------------------
        // GENERATE REGISTRATION DESCRIPTION
        // ------------------------------------

        registrationDescription =
          requiresApproval
            ? `${parentAgent.fullName} (${parentAgent.agentCode}) already has ${downlineCount} existing direct ${agentLevel} downlines. The automatic approval limit is ${downlineLimit}. Administrator approval is required.`
            : `${parentAgent.fullName} (${parentAgent.agentCode}) has ${downlineCount} existing direct ${agentLevel} downlines. This registration is within the automatic approval limit of ${downlineLimit}.`;
      }

      // ======================================
      // 9. DETERMINE INITIAL AGENT STATUS
      // ======================================

      const initialStatus = requiresApproval
        ? AgentStatus.PENDING
        : AgentStatus.ACTIVE;

      // ======================================
      // 10. CREATE AGENT
      // ======================================

      const agent =
        await tx.agent.create({
          data: {
            agentCode,

            profilePicture:
              profilePhotoPath,

            governmentId:
              governmentIdPath,

            username,

            fullName:
              payload.agentName
                .trim()
                .toLowerCase()
                .replace(
                  /\b\w/g,
                  (character) =>
                    character.toUpperCase()
                ),

            gender:
              payload.agentGender,

            birthDate:
              payload.dateBirth,

            address:
              payload.agentAdd,

            email:
              payload.email,

            telephone:
              payload.agentTel,

            SecondaryTel:
              payload.agentSecTel,

            status:
              initialStatus,

            level:
              agentLevel,

            parentAgentId:
              agentLevel === AgentLevel.L1
                ? null
                : parentAgentId,
          },
        });

      // ======================================
      // 11. ASSIGN AGENT TO BRANCH
      // ======================================

      await tx.agentBranch.create({
        data: {
          agentId: agent.id,

          branchId: branch.branchCode,
        },
      });

      // ======================================
      // 12. CREATE REGISTRATION AUDIT LOG
      // ======================================

      await createAgentRegistrationLog(
        tx,
        {
          agentId: agent.id,

          branchId:
            branch.branchCode,

          agentLevel:
            agent.level,

          action: requiresApproval
            ? "PENDING_APPROVAL"
            : "AUTO_APPROVED",

          reason:
            registrationReason,

          description:
            registrationDescription,

          previousStatus:
            null,

          newStatus:
            initialStatus,

          // ----------------------------------
          // L1 BRANCH LIMIT INFORMATION
          // ----------------------------------

          l1AgentCount,

          l1AgentLimit,

          // ----------------------------------
          // L2 / L3 DOWNLINE INFORMATION
          // ----------------------------------

          downlineCount,

          downlineLimit,

          parentAgentId:
            agentLevel === AgentLevel.L1
              ? null
              : parentAgentId,

          // ----------------------------------
          // REGISTERING USER
          // ----------------------------------

          performedById:
            performedById ?? null,
        }
      );

      // ======================================
      // 13. REGISTRATION REQUIRES APPROVAL
      // ======================================

      if (requiresApproval) {
        await tx.agentNotification.create({
          data: {
            agentId:
              agent.id,

            type:
              NotificationType.AGENT_REGISTRATION,

            title:
              "REGISTRATION PENDING",

            message:
              registrationDescription,
          },
        });

        return {
          agent,

          branch: {
            id:
              branch.branchCode,

            branchCode:
              branch.branchCode,
          },

          requiresApproval: true,

          activation: null,
        };
      }

      // ======================================
      // 14. AUTOMATIC AGENT ACTIVATION
      // ======================================

      const activation =
        await activateRegisteredAgent(
          tx,
          agent.id,
          hashedPassword,
          now
        );

      return {
        agent:
          activation.agent,

        branch: {
          id:
            branch.branchCode,

          branchCode:
            branch.branchCode,
        },

        requiresApproval: false,

        activation,
      };
    },

    {
      isolationLevel: "Serializable",
    }
  );


  // ==========================================
  // 15. NOTIFY ADMIN OF PENDING REGISTRATION
  // ==========================================

  if (result.requiresApproval) {

    try {

      emitAdminPendingRegistration({
        agentId: result.agent.id,

        agentCode: result.agent.agentCode,

        agentName: result.agent.fullName,

        agentLevel: result.agent.level,

        branchCode: result.branch.branchCode,

        status: "PENDING",

        createdAt:
          result.agent.createdAt.toISOString(),
      });

    } catch (error) {

      console.error(
        "[Registration Socket Notification Error]",
        error
      );
    }
  }

  // ==========================================
  // 15. SEND ACTIVATION NOTIFICATIONS
  // ==========================================

    // console.log("[Registration Result]", {
    //   agentId: result.agent.id,
    //   status: result.agent.status,
    //   requiresApproval: result.requiresApproval,
    //   hasActivation: Boolean(result.activation),
    //   hasPhone: Boolean(result.activation?.phone),
    // });

    // if (result.activation) {
    //   console.log("[Registration] Sending activation notifications...");

    //   await sendAgentActivationNotifications(
    //     result.activation,
    //     temporaryPassword
    //   );
    // }
    if (result.activation) {
      await sendAgentActivationNotifications(
        result.activation,
        temporaryPassword
      );
    }

  // ==========================================
  // 17. RETURN REGISTRATION RESULT
  // ==========================================

  return {
    agent:
      result.agent,

    branch:
      result.branch,

    requiresApproval:
      result.requiresApproval,

    message: result.requiresApproval
      ? "Agent registered successfully and is pending admin approval."
      : "Agent registered and activated successfully.",
  };
};


export const agentTransactions = async ({
  agentId,
  page = 1,
  limit = 10,
}: GetTransactionParams) => {

  const skip =
    (page - 1) * limit;

  const whereCondition = {
    receiverAgentId: agentId,
  };

  const [data, total] =
    await Promise.all([

      prisma.commissionTransaction.findMany({

        where: whereCondition,

        skip,

        take: limit,

        orderBy: {
          createdAt: "desc",
        },

        include: {

          sourceAgent: {
            select: {
              id: true,
              fullName: true,
              level: true,
              agentCode: true,
            },
          },

          receiverAgent: {
            select: {
              id: true,
              fullName: true,
              level: true,
              agentCode: true,
            },
          },

          commissionRule: true,
        },
      }),

      prisma.commissionTransaction.count({
        where: whereCondition,
      }),
    ]);

  return {

    data,

    total,

    page,

    limit,

    totalPages:
      Math.ceil(total / limit),
  };
};


export const agentTransactionsHist = async ({
  agentId,
  limit = 2,
  month,
  year,
}: TransactionHistParams) => {
  const dateFilter: any = {};

  if (month && year) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 1);

    dateFilter.createdAt = {
      gte: startDate,
      lt: endDate,
    };
  }

  const withdrawalDateFilter: any = {};

  if (month && year) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 1);

    withdrawalDateFilter.createdAt = {
      gte: startDate,
      lt: endDate,
    };
  }

  const [commissions, withdrawals] =
    await Promise.all([
      prisma.commissionTransaction.findMany({
        where: {
          receiverAgentId: agentId,
          ...dateFilter,
        },
        orderBy: {
          createdAt: "desc",
        },
        include: {
          sourceAgent: {
            select: {
              id: true,
              fullName: true,
              level: true,
              agentCode: true,
            },
          },
          receiverAgent: {
            select: {
              id: true,
              fullName: true,
              level: true,
              agentCode: true,
            },
          },
          commissionRule: true,
        },
      }),

      prisma.creditWithdrawalRequest.findMany({
        where: {
          agentId,
          ...withdrawalDateFilter,
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
    ]);

  const commissionItems = commissions.map((item) => ({
    id: item.id,
    type: "COMMISSION" as const,
    transactionType: item.commissionType,
    amount: Number(item.commissionAmount),
    status: "COMPLETED",
    remarks: item.remarks,
    createdAt: item.createdAt,

    sourceAgent: item.sourceAgent,
    receiverAgent: item.receiverAgent,

    raw: item,
  }));

  const withdrawalItems = withdrawals.map((item) => ({
    id: item.id,
    type: "WITHDRAWAL" as const,
    transactionType: "GCASH_WITHDRAWAL",
    amount: Number(item.amount),
    status: item.status,
    remarks: item.remarks,
    createdAt: item.createdAt,

    sourceAgent: null,
    receiverAgent: null,

    accountName: item.accountName,
    accountNumber: item.accountNumber,
    payoutChannel: item.payoutChannel,

    raw: item,
  }));

  const merged = [
    ...commissionItems,
    ...withdrawalItems,
  ].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
      new Date(a.createdAt).getTime()
  );

  const data = merged.slice(0, limit);

  return {
    data,
    total: merged.length,
    limit,
    totalPages: Math.ceil(merged.length / limit),
  };
};

export const agentMasterlist = async ({
  page = 1,
  limit = 10,
  search,
  status,
}: GetMasterlistParams) => {
  const skip = (page - 1) * limit;

  const whereCondition = {
    ...(status
      ? {
          status: status as AgentStatus,
        }
      : {
          status: {
            notIn: [
              AgentStatus.PENDING,
              AgentStatus.REJECTED,
            ],
          },
        }),

    ...(search?.trim() && {
      fullName: {
        contains: search.trim(),
        mode: "insensitive" as const,
      },
    }),

  };

  const [data, total] = await Promise.all([
    prisma.agent.findMany({
      where: whereCondition,
      skip,
      take: limit,
      orderBy: {
        createdAt: "desc",
      }
    }),

    prisma.agent.count({
      where: whereCondition,
    }),
  ]);

  return {
    data,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

export const getAllPendingReg = async ({
  page = 1,
  limit = 10,
  search,
}: GetPendingAgentParams) => {

  const skip =
    (page - 1) * limit;

  const whereCondition = {
    status: "PENDING" as const,

    ...(search && {
      fullName: {
        contains: search,
        mode: "insensitive" as const,
      },
    }),
  };

  const [data, total] =
    await Promise.all([

      prisma.agent.findMany({
        where: whereCondition,

        skip,

        take: limit,

        orderBy: {
          createdAt: "desc",
        },

   
      }),

      prisma.agent.count({
        where: whereCondition,
      }),
    ]);

  return {
    data,
    total,
    page,
    limit,
    totalPages: Math.ceil(
      total / limit
    ),
  };
};


// export const updateAgentRegistration = async (
//   agentId: string,
//   status: "ACTIVE" | "REJECTED"
// ) => {
//   const now = new Date();

//   const currentMonth = now.getMonth() + 1;
//   const currentYear = now.getFullYear();
//   const currentDay = now.getDate();

//   const isGracePeriod = currentDay > 12;

//   const cycleStartDate = new Date(
//     currentYear,
//     currentMonth - 1,
//     1
//   );

//   const cycleEndDate = new Date(
//     currentYear,
//     currentMonth,
//     0,
//     23,
//     59,
//     59
//   );

//   const temporaryPassword =
//     generateTemporaryPassword(8);

//   /*
//    * Generate the hash before opening the transaction.
//    * This avoids keeping the database transaction open
//    * while bcrypt performs CPU-intensive work.
//    */
//   const hashedPassword = await bcrypt.hash(
//     temporaryPassword,
//     10
//   );

//   const result = await prisma.$transaction(
//     async (tx) => {
//       const agent = await tx.agent.update({
//         where: {
//           id: agentId,
//         },
//         data: {
//           status,
//         },
//       });

//       let shouldSendApprovalEmail = false;

//       if (
//         status === "ACTIVE" &&
//         ["L1", "L2"].includes(agent.level)
//       ) {

//       const [
//         existingUserByAgent,
//         existingUserByEmail,
//         existingUserByUsername,
//       ] = await Promise.all([
//         tx.user.findUnique({
//           where: {
//             agentId: agent.id,
//           },
//         }),

//         agent.email
//           ? tx.user.findUnique({
//               where: {
//                 email: agent.email,
//               },
//             })
//           : Promise.resolve(null),

//         agent.username
//           ? tx.user.findUnique({
//               where: {
//                 username: agent.username,
//               },
//             })
//           : Promise.resolve(null),
//       ]);

//         if (existingUserByAgent) {
//           await Promise.all([
//             tx.user.update({
//               where: {
//                 id: existingUserByAgent.id,
//               },

//               data: {
//                 isActive: true,
//               },
//             }),

//             tx.agentNotification.create({
//               data: {
//                 agentId: agent.id,

//                 type:
//                   NotificationType.REACTIVATION_REQUEST,

//                 title: "ACCOUNT APPROVED",

//                 message:
//                   "Your account has been reactivated.",
//               },
//             }),
//           ]);
//         } else {
//           /*
//           * Another user already owns this email.
//           */
//           if (existingUserByEmail) {
//             throw new Error(
//               `EMAIL_ALREADY_IN_USE:${agent.email}`
//             );
//           }

//           /*
//           * Another user already owns this username.
//           */
//           if (existingUserByUsername) {
//             throw new Error(
//               `USERNAME_ALREADY_IN_USE:${agent.username}`
//             );
//           }

//           const agentRole =
//             await tx.role.findUnique({
//               where: {
//                 name: "AGENT_ACC",
//               },
//             });

//           if (!agentRole) {
//             throw new Error(
//               "AGENT_ACC role not found"
//             );
//           }

//           await Promise.all([
//             tx.user.create({
//               data: {
//                 email: agent.email,

//                 name: agent.fullName,

//                 username: agent.username,

//                 password: hashedPassword,

//                 isActive: true,

//                 agentId: agent.id,

//                 roles: {
//                   create: [
//                     {
//                       roleId: agentRole.id,
//                     },
//                   ],
//                 },
//               },
//             }),

//             tx.agentNotification.create({
//               data: {
//                 agentId: agent.id,

//                 type:
//                   NotificationType.AGENT_REGISTRATION,

//                 title: "ACCOUNT APPROVED",

//                 message:
//                   `Your account has been approved. Username: ${agent.username}`,
//               },
//             }),
//           ]);

//           shouldSendApprovalEmail =
//             Boolean(agent.email);
//         } 
//       } else {
//         await tx.agentNotification.create({
//           data: {
//             agentId: agent.id,

//             type:
//               NotificationType.AGENT_REGISTRATION,

//             title: "AGENT REGISTERED",

//             message:
//               "You're now registered as an Agent.",
//           },
//         });
//       }

//       /*
//        * This keeps your original maintenance-cycle logic:
//        * a cycle is created regardless of level/status.
//        */
//       await tx.agentMaintenanceCycle.create({
//         data: {
//           agentId: agent.id,

//           cycleMonth: currentMonth,

//           cycleYear: currentYear,

//           cycleStartDate,

//           cycleEndDate,

//           requiredSales:
//             isGracePeriod ? 0 : 1,

//           completedSales: 0,

//           remainingSales:
//             isGracePeriod ? 0 : 1,

//           isCompleted: isGracePeriod,

//           isFirstCycle: true,

//           status:
//             isGracePeriod
//               ? "GRACE"
//               : "ACTIVE",
//         },
//       });

//       const phone =
//         agent.telephone ||
//         agent.SecondaryTel ||
//         null;

//       return {
//         agent,
//         phone,
//         shouldSendApprovalEmail,
//       };
//     }
//   );

//   /*
//    * Email and SMS are external network operations.
//    * Run them after the database transaction commits.
//    */
//   const externalTasks: Promise<unknown>[] = [];

//   if (
//     result.shouldSendApprovalEmail &&
//     result.agent.email
//   ) {
//     externalTasks.push(
//       sendAgentApprovalEmail(
//         result.agent.email,
//         result.agent.fullName,
//         result.agent.username,
//         temporaryPassword
//       )
//     );
//   }

//   if (result.phone) {
//     const smsMessage = `You're now registered as an agent. Your account ${
//       isGracePeriod
//         ? "is currently under grace period. Your first active maintenance cycle will start next month."
//         : "is now active and ready to begin processing sales."
//     }

//     Please access our website to view your credit points and account details.

//     https://jamerogroupofcompanies.site/

//     Username: ${result.agent.username}
//     Temporary Password: ${temporaryPassword}

//     Please log in and change your password after your first login.`;

//         externalTasks.push(
//           sendSmsToGateway(
//             result.phone,
//             smsMessage
//           )
//         );
//   }

//   /*
//    * Email and SMS run simultaneously instead of
//    * waiting for one before starting the other.
//    */
//   if (externalTasks.length > 0) {
//     await Promise.all(externalTasks);
//   }

//   return result.agent;
// };

export const updateAgentRegistration = async (
  agentId: string,
  status: "ACTIVE" | "REJECTED",
  performedById: number
) => {
  // ==========================================
  // 1. VALIDATE REQUESTED STATUS
  // ==========================================

  if (
    status !== "ACTIVE" &&
    status !== "REJECTED"
  ) {
    throw new Error(
      "Invalid registration status."
    );
  }

  const now = new Date();

  // ==========================================
  // 2. GENERATE TEMPORARY PASSWORD
  // ==========================================

  const temporaryPassword =
    status === "ACTIVE"
      ? generateTemporaryPassword(8)
      : "";

  const hashedPassword =
    status === "ACTIVE"
      ? await bcrypt.hash(
          temporaryPassword,
          10
        )
      : "";

  // ==========================================
  // 3. DATABASE TRANSACTION
  // ==========================================

  const result = await prisma.$transaction(
    async (tx) => {
      // ======================================
      // 4. RETRIEVE AGENT
      // ======================================

      const existingAgent =
        await tx.agent.findUnique({
          where: {
            id: agentId,
          },
        });

      if (!existingAgent) {
        throw new Error(
          "Agent not found."
        );
      }

      // ======================================
      // 5. VALIDATE REGISTRATION STATUS
      // ======================================

      if (
        existingAgent.status !==
        AgentStatus.PENDING
      ) {
        throw new AppError(
          "Only pending agent registrations can be approved or rejected.",
          409
        );
      }

      // ======================================
      // 6. RETRIEVE ORIGINAL REGISTRATION LOG
      // ======================================

      const pendingRegistrationLog =
        await tx.agentRegistrationLog.findFirst({
          where: {
            agentId,

            action: "PENDING_APPROVAL",
          },

          orderBy: {
            createdAt: "desc",
          },

          select: {
            id: true,

            branchId: true,

            reason: true,

            description: true,

            l1AgentCount: true,

            l1AgentLimit: true,
          },
        });

      // ======================================
      // 7. DETERMINE REGISTRATION BRANCH
      // ======================================

      /*
       * Newly registered agents will have
       * a pending registration log.
       *
       * Existing pending agents registered
       * before the logging feature may not
       * have one.
       */

      let branchId =
        pendingRegistrationLog?.branchId;

      if (!branchId) {
        const assignedBranches =
          await tx.agentBranch.findMany({
            where: {
              agentId,
            },

            select: {
              branchId: true,
            },

            take: 2,
          });

        if (assignedBranches.length === 0) {
          throw new AppError(
            "Agent registration branch not found.",
            409
          );
        }

        if (assignedBranches.length > 1) {
          throw new AppError(
            "Unable to determine the original registration branch.",
            409
          );
        }

        branchId =
          assignedBranches[0]!.branchId;
      }

      // ======================================
      // 8. CLAIM PENDING REGISTRATION
      // ======================================

      const updated =
        await tx.agent.updateMany({
          where: {
            id: agentId,

            status: AgentStatus.PENDING,
          },

          data: {
            status,
          },
        });

      if (updated.count !== 1) {
        throw new AppError(
          "This registration has already been processed.",
          409
        );
      }

      // ======================================
      // 9. CREATE ADMIN DECISION LOG
      // ======================================

      const isApproved =
        status === "ACTIVE";

      const decisionDescription =
        isApproved
          ? `Agent registration for ${existingAgent.fullName} was manually approved by an administrator.`
          : `Agent registration for ${existingAgent.fullName} was rejected by an administrator.`;

      await createAgentRegistrationLog(
        tx,
        {
          agentId,

          branchId,

          agentLevel:
            existingAgent.level,

          action: isApproved
            ? "MANUALLY_APPROVED"
            : "REJECTED",

          reason: isApproved
            ? "ADMIN_APPROVAL"
            : "ADMIN_REJECTION",

          description:
            decisionDescription,

          previousStatus:
            AgentStatus.PENDING,

          newStatus: isApproved
            ? AgentStatus.ACTIVE
            : AgentStatus.REJECTED,

          l1AgentCount:
            pendingRegistrationLog?.l1AgentCount ??
            null,

          l1AgentLimit:
            pendingRegistrationLog?.l1AgentLimit ??
            null,

          performedById,
        }
      );

      // ======================================
      // 10. REJECT REGISTRATION
      // ======================================

      if (status === "REJECTED") {
        const agent =
          await tx.agent.findUniqueOrThrow({
            where: {
              id: agentId,
            },
          });

        await tx.agentNotification.create({
          data: {
            agentId: agent.id,

            type:
              NotificationType.AGENT_REGISTRATION,

            title:
              "REGISTRATION REJECTED",

            message:
              "Your agent registration has been rejected. Please contact your branch for further assistance.",
          },
        });

        return {
          agent,

          activation: null,
        };
      }

      // ======================================
      // 11. APPROVE AND ACTIVATE REGISTRATION
      // ======================================

      const activation =
        await activateRegisteredAgent(
          tx,
          agentId,
          hashedPassword,
          now
        );

      return {
        agent: activation.agent,

        activation,
      };
    }
  );

  // ==========================================
  // 12. SEND ACTIVATION NOTIFICATIONS
  // ==========================================

  if (result.activation) {
    await sendAgentActivationNotifications(
      result.activation,
      temporaryPassword
    );
  }

  // ==========================================
  // 13. RETURN UPDATED AGENT
  // ==========================================

  return result.agent;
};


export const droppedOrSuspendedAgentService = async (
  agentId: string,
  status: "DROPPED" | "SUSPENDED" | "REMOVE"
) => {
  return prisma.$transaction(async (tx) => {
    const agent = await tx.agent.update({
      where: {
        id: agentId,
      },
      data: {
        status,
      },
    });

    // Deactivate associated user account
    const existingUser = await tx.user.findUnique({
      where: {
        agentId: agent.id,
      },
    });

    if (existingUser) {
      await tx.user.update({
        where: {
          id: existingUser.id,
        },
        data: {
          isActive: false,
        },
      });
    }
    
    let type: NotificationType;
    let title: string;
    let message: string;

    switch (status) {
      case "DROPPED":
        type = NotificationType.MAINTENANCE_DROPPED;
        title = "ACCOUNT DROPPED";
        message = `Your account has been dropped. Username: ${agent.username}`;
        break;

      case "SUSPENDED":
        type = NotificationType.MAINTENANCE_SUSPENDED;
        title = "ACCOUNT SUSPENDED";
        message = `Your account has been suspended. Username: ${agent.username}`;
        break;

      case "REMOVE":
        type = NotificationType.MAINTENANCE_DROPPED; // change if you have a REMOVE notification type
        title = "ACCOUNT REMOVED";
        message = `Your account has been removed. Username: ${agent.username}`;
        break;
    }

    await tx.agentNotification.create({
      data: {
        agentId: agent.id,
        type,
        title,
        message,
      },
    });

    return agent;
  });
};

export const getAgentDetails = async (
  agentId: string
) => {
  const currentDate =
    new Date();

  const currentMonth =
    currentDate.getMonth() + 1;

  const currentYear =
    currentDate.getFullYear();


  // =====================================================
  // GET AGENT
  // =====================================================

  const agent =
    await prisma.agent.findUnique({
      where: {
        id: agentId,
      },

      include: {
        // ===============================================
        // PARENT
        // ===============================================

        parentAgent: {
          select: {
            id: true,
            fullName: true,
            level: true,
            agentCode: true,
          },
        },


        // ===============================================
        // DIRECT DOWNLINES
        //
        // L1 -> direct L2
        // L2 -> direct L3
        //
        // Also retrieve nested downlines so an L1 can
        // receive its indirect L3 descendants.
        // ===============================================

        downlines: {
          select: {
            id: true,
            fullName: true,
            level: true,
            status: true,

            downlines: {
              select: {
                id: true,
                fullName: true,
                level: true,
                status: true,
              },

              orderBy: {
                fullName:
                  "asc",
              },
            },
          },

          orderBy: {
            fullName:
              "asc",
          },
        },


        // ===============================================
        // COMMISSIONS
        // ===============================================

        commissionsEarned: {
          include: {
            sourceAgent: {
              select: {
                fullName:
                  true,

                level:
                  true,
              },
            },

            commissionRule:
              true,
          },

          orderBy: {
            createdAt:
              "desc",
          },
        },


        // ===============================================
        // CURRENT MAINTENANCE
        // ===============================================

        maintenanceCycles: {
          where: {
            cycleMonth:
              currentMonth,

            cycleYear:
              currentYear,
          },

          orderBy: {
            createdAt:
              "desc",
          },

          take: 1,
        },


        // ===============================================
        // NOTIFICATIONS
        // ===============================================

        notifications: {
          orderBy: {
            createdAt:
              "desc",
          },

          take: 20,
        },
      },
    });


  if (!agent) {
    throw new Error(
      "Agent not found"
    );
  }


  // =====================================================
  // DIRECT DOWNLINES
  // =====================================================

  const directDownlines =
    agent.downlines.map(
      ({
        downlines:
          _nestedDownlines,

        ...downline
      }) =>
        downline
    );


  // =====================================================
  // INDIRECT L3 DOWNLINES
  //
  // Only L1 needs descendants through L2.
  // =====================================================

  const indirectL3Downlines =
    agent.level === "L1"
      ? agent.downlines.flatMap(
          (
            level2Agent
          ) =>
            level2Agent
              .downlines
        )
      : [];


  // =====================================================
  // COMBINE
  // =====================================================

  const combinedDownlines =
    agent.level === "L1"
      ? [
          ...directDownlines,
          ...indirectL3Downlines,
        ]
      : directDownlines;


  // =====================================================
  // REMOVE DUPLICATES
  // =====================================================

  const uniqueDownlines =
    Array.from(
      new Map(
        combinedDownlines.map(
          (
            downline
          ) => [
            downline.id,
            downline,
          ]
        )
      ).values()
    ).sort(
      (
        first,
        second
      ) =>
        first.fullName.localeCompare(
          second.fullName
        )
    );


  // =====================================================
  // GET DOWNLINE IDS
  // =====================================================

  const downlineIds =
    uniqueDownlines.map(
      (
        downline
      ) =>
        downline.id
    );


  // =====================================================
  // DIRECT SALES
  //
  // sourceAgentId = agent who made the sale
  // commissionType = DIRECT
  //
  // _count = number of direct sales
  // _sum.saleAmount = total amount of those sales
  // =====================================================

  const directSalesGrouped =
    downlineIds.length > 0
      ? await prisma
          .commissionTransaction
          .groupBy({
            by: [
              "sourceAgentId",
            ],

            where: {
              sourceAgentId: {
                in:
                  downlineIds,
              },

              commissionType:
                "DIRECT",
            },

            _count: {
              _all:
                true,
            },

            _sum: {
              saleAmount:
                true,
            },
          })
      : [];


  // =====================================================
  // CREATE LOOKUP MAP
  // =====================================================

  const directSalesMap =
    new Map(
      directSalesGrouped.map(
        (
          row
        ) => [
          row.sourceAgentId,

          {
            count:
              row._count._all,

            amount:
              Number(
                row._sum
                  .saleAmount ??
                  0
              ),
          },
        ]
      )
    );


  // =====================================================
  // ADD SALES DATA TO EACH DOWNLINE
  // =====================================================

  const downlinesWithSales =
    uniqueDownlines.map(
      (
        downline
      ) => {
        const sales =
          directSalesMap.get(
            downline.id
          );

        return {
          ...downline,

          directSalesCount:
            sales?.count ??
            0,

          directSalesAmount:
            sales?.amount ??
            0,
        };
      }
    );


  // =====================================================
  // RESPONSE
  // =====================================================

  return {
    ...agent,

    downlines:
      downlinesWithSales,
  };
};

export const readAllNotif = async (
  agentId: string
) => {
  const result = await prisma.agentNotification.updateMany({
    where:{
      agentId,
      isRead:false,
    },
    data: {
      isRead: true,
    },
  });

  return result;
}


export const updateAgentAccountService =
  async (
    userId: number,
    payload: UpdateAgentAccSchema
  ) => {

    const user =
      await prisma.user.findUnique({
        where: {
          id: userId,
        },
        include: {
          agent: true,
        },
      });

    if (!user) {
      throw new Error(
        "USER_NOT_FOUND"
      );
    }

    if (!user.agentId) {
      throw new Error(
        "AGENT_NOT_FOUND"
      );
    }

    const updateUserData: any = {};

    const updateAgentData: any = {};

    if (payload.email) {
      updateUserData.email =
        payload.email;

      updateAgentData.email =
        payload.email;
    }

    if (payload.agentTel) {
      updateAgentData.telephone =
        payload.agentTel;
    }

    if (
      payload.password &&
      payload.password.trim() !== ""
    ) {
      updateUserData.password =
        await bcrypt.hash(
          payload.password,
          10
        );
    }

    return prisma.$transaction(
      async (tx) => {

        await tx.user.update({
          where: {
            id: userId,
          },
          data: updateUserData,
        });

        const agent =
          await tx.agent.update({
            where: {
              id: user.agentId!,
            },
            data: updateAgentData,
          });



        return agent;
      }
    );
  };


export const updateAdminAccountService =
  async (
    userId: number,
    payload: UpdateAdminAccSchema
  ) => {
    const user =
      await prisma.user.findUnique({
        where: {
          id: userId,
        },
        select: {
          id: true,
        },
      });

    if (!user) {
      throw new Error(
        "USER_NOT_FOUND"
      );
    }

    const updateUserData: {
      email?: string;
      password?: string;
    } = {};

    if (payload.email?.trim()) {
      updateUserData.email =
        payload.email.trim();
    }

    if (
      payload.password?.trim()
    ) {
      updateUserData.password =
        await bcrypt.hash(
          payload.password,
          10
        );
    }

    if (
      Object.keys(updateUserData).length === 0
    ) {
      throw new Error(
        "NO_FIELDS_TO_UPDATE"
      );
    }

    return prisma.user.update({
      where: {
        id: userId,
      },
      data: updateUserData,
      select: {
        id: true,
        email: true,
        username: true,
      },
    });
  };


export const getAgentRemainingSales = async (
  agentId: string
): Promise<GetRemainingSalesResponse> => {

  const agent =
    await prisma.agent.findUnique({
      where: {
        id: agentId,
      },

      select: {
        id: true,
        status: true,
      },
    });

  if (!agent) {
    throw new Error(
      "Agent not found"
    );
  }

  if (agent.status === "ACTIVE") {

    const activeCycle =
      await prisma.agentMaintenanceCycle.findFirst({
        where: {
          agentId: agent.id,
          status: "ACTIVE",
        },

        orderBy: {
          createdAt: "desc",
        },
      });

    return {
      status: agent.status,
      remainingSales:
        activeCycle?.remainingSales ?? 0,
    };
  }

  if (agent.status === "PROBATION") {

    const probationRequest =
      await prisma.agentReactivationRequest.findFirst({
        where: {
          agentId: agent.id,

          status: "PROBATION",
        },

        orderBy: {
          createdAt: "desc",
        },
      });

    if (!probationRequest) {
      return {
        status: agent.status,
        remainingSales: 0,
      };
    }

    return {
      status: agent.status,

      remainingSales:
        Math.max(
          probationRequest.requiredSales -
          probationRequest.completedSales,
          0
        ),
    };
  }

  return {
    status: agent.status,
    remainingSales: 0,
  };
};





// Edit Agent 

export async function getAgentEditDetailsService(
  agentId: string
): Promise<AgentEditDetails> {
  const agent =
    await prisma.agent.findUnique({
      where: {
        id:
          agentId,
      },

      select: {
        id:
          true,

        fullName:
          true,

        agentCode:
          true,

        level:
          true,

        status:
          true,

        gender:
          true,

        birthDate:
          true,

        address:
          true,

        email:
          true,

        telephone:
          true,

        SecondaryTel:
          true,

        user: {
          select: {
            username:
              true,
          },
        },
      },
    });

  if (!agent) {
    throw new Error(
      "Agent not found."
    );
  }

  return {
    id:
      agent.id,

    fullName:
      agent.fullName,

    agentCode:
      agent.agentCode,

    username:
      agent.user?.username ??
      null,

    level:
      agent.level,

    status:
      agent.status,

    gender:
      parseAgentGender(
        agent.gender
      ),

    birthDate:
      formatDateForResponse(
        agent.birthDate
      ),

    address:
      agent.address,

    email:
      agent.email,

    telephone:
      agent.telephone,

    secondaryTel:
      agent.SecondaryTel,
  };
}


// export async function updateAgentDetailsService(
//   agentId: string,
//   payload: UpdateAgentDetailsPayload
// ): Promise<AgentEditDetails> {
//   const fullName =
//     payload.fullName.trim();

//   const username =
//     normalizeNullableString(
//       payload.username
//     );

//   const email =
//     normalizeNullableString(
//       payload.email
//     );

//   const telephone =
//     normalizeNullableString(
//       payload.telephone
//     );

//   const secondaryTel =
//     normalizeNullableString(
//       payload.secondaryTel
//     );

//   const address =
//     normalizeNullableString(
//       payload.address
//     );

//   if (!fullName) {
//     throw new Error(
//       "Agent full name is required."
//     );
//   }

//   if (
//     !Object.values(
//       AgentLevel
//     ).includes(
//       payload.level as AgentLevel
//     )
//   ) {
//     throw new Error(
//       "Invalid agent level."
//     );
//   }

//   if (
//     !Object.values(
//       AgentStatus
//     ).includes(
//       payload.status as AgentStatus
//     )
//   ) {
//     throw new Error(
//       "Invalid agent status."
//     );
//   }

//   const requestedLevel =
//     payload.level as AgentLevel;

//   const gender =
//     parseAgentGender(
//       payload.gender
//     );

//   const existingAgent =
//     await prisma.agent.findUnique({
//       where: {
//         id: agentId,
//       },

//       select: {
//         id: true,
//         level: true,
//         parentAgentId: true,
//       },
//     });

//   if (!existingAgent) {
//     throw new Error(
//       "Agent not found."
//     );
//   }

//   /*
//    * Enforce:
//    *
//    * L1 -> L1 only
//    * L2 -> L2 or L1
//    * L3 -> L3 or L2
//    */
//   validateAgentLevelChange(
//     existingAgent.level,
//     requestedLevel
//   );

//   if (username) {
//     const existingUsername =
//       await prisma.user.findFirst({
//         where: {
//           username,

//           NOT: {
//             agentId:
//               existingAgent.id,
//           },
//         },

//         select: {
//           id: true,
//         },
//       });

//     if (existingUsername) {
//       throw new Error(
//         "Username is already in use."
//       );
//     }
//   }

//   if (email) {
//     const existingEmail =
//       await prisma.agent.findFirst({
//         where: {
//           email,

//           NOT: {
//             id: agentId,
//           },
//         },

//         select: {
//           id: true,
//         },
//       });

//     if (existingEmail) {
//       throw new Error(
//         "Email is already assigned to another agent."
//       );
//     }
//   }

//   const isLevelChanged =
//     existingAgent.level !==
//     requestedLevel;

//   const isPromotedToL1 =
//     existingAgent.level ===
//       AgentLevel.L2 &&
//     requestedLevel ===
//       AgentLevel.L1;

//   const isPromotedToL2 =
//     existingAgent.level ===
//       AgentLevel.L3 &&
//     requestedLevel ===
//       AgentLevel.L2;

//   await prisma.$transaction(
//     async (tx) => {
//       /*
//        * Promoted L1 and L2 agents must no longer
//        * have their previous parent/upline.
//        */
//       const newParentAgentId =
//         isPromotedToL1 ||
//         isPromotedToL2
//           ? null
//           : existingAgent.parentAgentId;

//       await tx.agent.update({
//         where: {
//           id: agentId,
//         },

//         data: {
//           fullName,

//           level:
//             requestedLevel,

//           status:
//             payload.status as AgentStatus,

//           gender,

//           birthDate:
//             parseNullableDate(
//               payload.birthDate
//             ),

//           address,
//           email,
//           telephone,

//           SecondaryTel:
//             secondaryTel,

//           parentAgentId:
//             newParentAgentId,
//         },
//       });

//       /*
//        * When an L2 becomes L1, its direct L3
//        * downlines become L2.
//        *
//        * They remain assigned to the newly
//        * promoted L1 agent.
//        */
//       if (isPromotedToL1) {
//         await tx.agent.updateMany({
//           where: {
//             parentAgentId:
//               agentId,

//             level:
//               AgentLevel.L3,
//           },

//           data: {
//             level:
//               AgentLevel.L2,
//           },
//         });
//       }

//       /*
//        * Keep the linked user account username
//        * synchronized when a user account exists.
//        */
//       if (username) {
//         const linkedUser =
//           await tx.user.findUnique({
//             where: {
//               agentId:
//                 existingAgent.id,
//             },

//             select: {
//               id: true,
//             },
//           });

//         if (linkedUser) {
//           await tx.user.update({
//             where: {
//               agentId:
//                 existingAgent.id,
//             },

//             data: {
//               username,
//             },
//           });
//         }
//       }
//     }
//   );

//   return getAgentEditDetailsService(
//     agentId
//   );
// }



export async function updateAgentDetailsService(
  agentId: string,
  payload: UpdateAgentDetailsPayload
): Promise<AgentEditDetails> {
  const fullName =
    payload.fullName.trim();

  const username =
    normalizeNullableString(
      payload.username
    );

  const email =
    normalizeNullableString(
      payload.email
    );

  const telephone =
    normalizeNullableString(
      payload.telephone
    );

  const secondaryTel =
    normalizeNullableString(
      payload.secondaryTel
    );

  const address =
    normalizeNullableString(
      payload.address
    );

  if (!fullName) {
    throw new Error(
      "Agent full name is required."
    );
  }

  if (
    !Object.values(
      AgentLevel
    ).includes(
      payload.level as AgentLevel
    )
  ) {
    throw new Error(
      "Invalid agent level."
    );
  }

 

  const requestedLevel =
    payload.level as AgentLevel;


  const gender =
    parseAgentGender(
      payload.gender
    );

  const existingAgent =
    await prisma.agent.findUnique({
      where: {
        id: agentId,
      },

      select: {
        id: true,
        level: true,
        parentAgentId: true,
      },
    });

  if (!existingAgent) {
    throw new Error(
      "Agent not found."
    );
  }

  validateAgentLevelChange(
    existingAgent.level,
    requestedLevel
  );

  const isPromotedToL1 =
    existingAgent.level ===
      AgentLevel.L2 &&
    requestedLevel ===
      AgentLevel.L1;

  const isPromotedToL2 =
    existingAgent.level ===
      AgentLevel.L3 &&
    requestedLevel ===
      AgentLevel.L2;

  /*
   * Validate the selected new upline when an
   * L3 agent is promoted to L2.
   */
  let validatedNewUplineId:
    string | null =
      existingAgent.parentAgentId;

  if (isPromotedToL2) {
    if (!payload.newUplineId) {
      throw new Error(
        "A new L1 upline is required when promoting an L3 agent to L2."
      );
    }

    if (
      payload.newUplineId ===
      agentId
    ) {
      throw new Error(
        "An agent cannot be assigned as their own upline."
      );
    }

    const newUpline =
      await prisma.agent.findUnique({
        where: {
          id:
            payload.newUplineId,
        },

        select: {
          id: true,
          level: true,
          status: true,
        },
      });

    if (!newUpline) {
      throw new Error(
        "Selected upline was not found."
      );
    }

    if (
      newUpline.level !==
      AgentLevel.L1
    ) {
      throw new Error(
        "The selected upline must be an L1 agent."
      );
    }

    if (
      newUpline.status !==
      AgentStatus.ACTIVE
    ) {
      throw new Error(
        "The selected upline must be active."
      );
    }

    validatedNewUplineId =
      newUpline.id;
  }

  const [
    existingUsername,
    existingEmail,
  ] = await Promise.all([
    username
      ? prisma.user.findFirst({
          where: {
            username,

            NOT: {
              agentId:
                existingAgent.id,
            },
          },

          select: {
            id: true,
          },
        })
      : Promise.resolve(null),

    email
      ? prisma.agent.findFirst({
          where: {
            email,

            NOT: {
              id: agentId,
            },
          },

          select: {
            id: true,
          },
        })
      : Promise.resolve(null),
  ]);

  if (existingUsername) {
    throw new Error(
      "Username is already in use."
    );
  }

  if (existingEmail) {
    throw new Error(
      "Email is already assigned to another agent."
    );
  }

  await prisma.$transaction(
    async (tx) => {
      /*
       * L2 -> L1:
       * Remove the promoted agent's current upline.
       *
       * L3 -> L2:
       * Assign the selected active L1 as the new upline.
       *
       * No level change:
       * Preserve the current parent.
       */
      const nextParentAgentId =
        isPromotedToL1
          ? null
          : isPromotedToL2
            ? validatedNewUplineId
            : existingAgent.parentAgentId;

      await tx.agent.update({
        where: {
          id: agentId,
        },

        data: {
          fullName,

          ...(username
            ? {
                username,
              }
            : {}),

          level:
            requestedLevel,


          gender,

          birthDate:
            parseNullableDate(
              payload.birthDate
            ),

          address,
          email,
          telephone,

          SecondaryTel:
            secondaryTel,

          parentAgentId:
            nextParentAgentId,
        },
      });

      /*
       * When an L2 becomes L1, promote its direct
       * L3 downlines to L2.
       *
       * They remain under this newly promoted L1.
       */
      if (isPromotedToL1) {
        await tx.agent.updateMany({
          where: {
            parentAgentId:
              agentId,

            level:
              AgentLevel.L3,
          },

          data: {
            level:
              AgentLevel.L2,
          },
        });
      }

      /*
       * Synchronize the username of the linked
       * user account when one exists.
       */
      if (username) {
        const linkedUser =
          await tx.user.findUnique({
            where: {
              agentId:
                existingAgent.id,
            },

            select: {
              id: true,
            },
          });

        if (linkedUser) {
          await tx.user.update({
            where: {
              agentId:
                existingAgent.id,
            },

            data: {
              username,
            },
          });
        }
      }
    }
  );

  return getAgentEditDetailsService(
    agentId
  );
}


export const getAgentPromotionRecommendationsService =
  async ({
    page = 1,
    limit = 10,
    search,
    status,
  }: ListParams) => {
    const safePage = Math.max(page, 1);
    const safeLimit = Math.max(limit, 1);

    const skip =
      (safePage - 1) * safeLimit;

    const where = {
      ...(status &&
      status !== "ALL"
        ? {
            status:
              status as
                | "PENDING"
                | "PROMOTED"
                | "REJECTED",
          }
        : {}),

      ...(search
        ? {
            OR: [
              {
                agent: {
                  fullName: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },

              {
                agent: {
                  agentCode: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },

              {
                remarks: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
    };

    const [data, total] =
      await prisma.$transaction([
        prisma.agentRecomForPromotion.findMany({
          where,

          skip,

          take: safeLimit,

          orderBy: {
            createdAt: "desc",
          },

          include: {
            agent: {
              select: {
                id: true,
                fullName: true,
                agentCode: true,
                level: true,
                status: true,
              },
            },

            submittedByUser: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        }),

        prisma.agentRecomForPromotion.count({
          where,
        }),
      ]);

    return {
      data,
      page: safePage,
      limit: safeLimit,
      total,
      totalPages:
        Math.ceil(
          total / safeLimit
        ),
    };
  };




export const updateRecomProm = async (
  recomId: string,
  payload: PromotionPayload
) => {
  const existingRecom =
    await prisma.agentRecomForPromotion.findUnique({
      where: {
        id: recomId,
      },

      select: {
        id: true,
        status: true,

        agent: {
          select: {
            id: true,
            agentCode: true,
            level: true,
            status: true,
            parentAgentId: true,
          },
        },
      },
    });

  if (!existingRecom) {
    throw new Error(
      "Recommendation promotion not found."
    );
  }

  if (
    existingRecom.status !==
    RecoPromotionStatus.PENDING
  ) {
    throw new Error(
      "This recommendation has already been processed."
    );
  }

  if (
    !Object.values(AgentLevel).includes(
      payload.PromotedTo as AgentLevel
    )
  ) {
    throw new Error(
      "Invalid agent level."
    );
  }

  const requestedLevel =
    payload.PromotedTo as AgentLevel;

  validateAgentLevelChange(
    existingRecom.agent.level,
    requestedLevel
  );

  const isPromotedToL1 =
    existingRecom.agent.level ===
      AgentLevel.L2 &&
    requestedLevel ===
      AgentLevel.L1;

  const isPromotedToL2 =
    existingRecom.agent.level ===
      AgentLevel.L3 &&
    requestedLevel ===
      AgentLevel.L2;

  let validatedNewUplineId:
    | string
    | null =
    existingRecom.agent.parentAgentId;

  /*
   * L3 -> L2 requires a new active L1 upline.
   */
  if (isPromotedToL2) {
    if (!payload.newUplineId) {
      throw new Error(
        "A new L1 upline is required when promoting an L3 agent to L2."
      );
    }

    // IMPORTANT:
    // Compare IDs, not agentCode.
    if (
      payload.newUplineId ===
      existingRecom.agent.id
    ) {
      throw new Error(
        "An agent cannot be assigned as their own upline."
      );
    }

    const newUpline =
      await prisma.agent.findUnique({
        where: {
          id: payload.newUplineId,
        },

        select: {
          id: true,
          agentCode: true,
          fullName: true,
          level: true,
          status: true,
        },
      });

    if (!newUpline) {
      throw new Error(
        "Selected upline was not found."
      );
    }

    if (
      newUpline.level !== AgentLevel.L1
    ) {
      throw new Error(
        "The selected upline must be an L1 agent."
      );
    }

    if (
      newUpline.status !== AgentStatus.ACTIVE
    ) {
      throw new Error(
        "The selected upline must be active."
      );
    }

    validatedNewUplineId =
      newUpline.id;
  }

  return prisma.$transaction(
    async (tx) => {
      /*
       * L2 -> L1
       * Remove current parent.
       *
       * L3 -> L2
       * Assign selected L1.
       */
      const nextParentAgentId =
        isPromotedToL1
          ? null
          : isPromotedToL2
          ? validatedNewUplineId
          : existingRecom.agent
              .parentAgentId;

      const updatedAgent =
        await tx.agent.update({
          where: {
            // FIXED
            id: existingRecom.agent.id,
          },

          data: {
            level: requestedLevel,

            parentAgentId:
              nextParentAgentId,
          },

          select: {
            id: true,
            agentCode: true,
            fullName: true,
            level: true,
            parentAgentId: true,
          },
        });

      /*
       * L2 -> L1:
       *
       * Existing direct L3 children become L2.
       *
       * They remain under this agent because
       * parentAgentId already points to this
       * agent's ID.
       */
      if (isPromotedToL1) {
        await tx.agent.updateMany({
          where: {
            // FIXED
            parentAgentId:
              existingRecom.agent.id,

            level: AgentLevel.L3,
          },

          data: {
            level: AgentLevel.L2,
          },
        });
      }

      const updatedRecommendation =
        await tx.agentRecomForPromotion.update({
          where: {
            id: recomId,
          },

          data: {
            status:
              RecoPromotionStatus.PROMOTED,
          },
        });

      return {
        recommendation:
          updatedRecommendation,

        agent: updatedAgent,
      };
    }
  );
};



export const rejectRecomPromotion = async (
  RecomId: string,
  remarks: string
) => {
  const existingRecom =
    await prisma.agentRecomForPromotion.findUnique({
      where: {
        id: RecomId,
      },
    });

  if (!existingRecom) {
    throw new Error(
      "Recommendation promotion not found."
    );
  }

  if (
    existingRecom.status !==
    RecoPromotionStatus.PENDING
  ) {
    throw new Error(
      "Only pending recommendations can be rejected."
    );
  }

  const rejectionRemarks =
    remarks?.trim();

  if (!rejectionRemarks) {
    throw new Error(
      "Rejection reason is required."
    );
  }

  const rejectedRecommendation =
    await prisma.agentRecomForPromotion.update({
      where: {
        id: RecomId,
      },
      data: {
        status:
          RecoPromotionStatus.REJECTED,

        remarks:
          rejectionRemarks,
      },
      include: {
        agent: {
          select: {
            id: true,
            agentCode: true,
            fullName: true,
            level: true,
          },
        },
      },
    });

  return rejectedRecommendation;
};





// Function to fetch agent transaction in agent webpage account 

export const getAgentMonthlyTransactionCounts = async (
  agentId: string,
  year?: number
) => {
  const targetYear =
    year ?? new Date().getFullYear();

  const agent =
    await prisma.agent.findUnique({
      where: {
        id: agentId,
      },
      select: {
        id: true,
        fullName: true,
        agentCode: true,
        level: true,
      },
    });

  if (!agent) {
    throw new Error(
      "Agent not found."
    );
  }

  const startOfYear =
    new Date(
      targetYear,
      0,
      1
    );

  const startOfNextYear =
    new Date(
      targetYear + 1,
      0,
      1
    );

  const transactions =
    await prisma.commissionTransaction.findMany({
      where: {
        receiverAgentId:
          agentId,

        createdAt: {
          gte: startOfYear,
          lt: startOfNextYear,
        },
      },

      select: {
        createdAt: true,
      },
    });

  const counts =
    Array(12).fill(0);

  for (
    const transaction of
    transactions
  ) {
    const monthIndex =
      transaction.createdAt.getMonth();

    counts[monthIndex] += 1;
  }

  const monthlyTransactions =
    counts.map(
      (count, index) => ({
        month: index + 1,

        label:
          new Date(
            targetYear,
            index,
            1
          ).toLocaleString(
            "en-US",
            {
              month: "long",
            }
          ),

        count,
      })
    );

  const totalTransactions =
    counts.reduce(
      (
        total,
        count
      ) => total + count,
      0
    );

  return {
    agent,
    year:
      targetYear,

    totalTransactions,

    monthlyTransactions,
  };
};



// Agent Recommendation Button from Upline Downlines 

export const createPromotionRecommendationService = async (
  agentId: string,
  submittedByUserId: number,
  remarks?: string
) => {
  const agent = await prisma.agent.findUnique({
    where: {
      id: agentId,
    },
    select: {
      id: true,
      fullName: true,
      agentCode: true,
      level: true,
      status: true,
    },
  });

  if (!agent) {
    throw new Error("Agent not found.");
  }

  const existingRecommendation =
    await prisma.agentRecomForPromotion.findFirst({
      where: {
        agentId,
        status: RecoPromotionStatus.PENDING,
      },
    });

  if (existingRecommendation) {
    throw new Error(
      "This agent already has a pending promotion recommendation."
    );
  }

  const recommendation =
    await prisma.agentRecomForPromotion.create({
      data: {
        agentId,
        submittedByUserId,
        remarks: remarks?.trim() || null,
        status: RecoPromotionStatus.PENDING,
      },

      include: {
        agent: {
          select: {
            id: true,
            fullName: true,
            agentCode: true,
            level: true,
            status: true,
          },
        },

        submittedByUser: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

  emitAdminPromotionRecommendation({
    recommendationId:
      recommendation.id,

    agentId:
      recommendation.agent.id,

    agentName:
      recommendation.agent.fullName,

    agentCode:
      recommendation.agent.agentCode,

    level:
      recommendation.agent.level,

    status:
      recommendation.status,

    createdAt:
      recommendation.createdAt,
  });

  return recommendation;
};


export const getAgentDirectCommissionsService = async (
  agentId: string,
  page = 1,
  limit = 10
) => {
  const safePage = Number.isSafeInteger(page)
    ? Math.max(page, 1)
    : 1;

  const safeLimit = Number.isSafeInteger(limit)
    ? Math.min(Math.max(limit, 1), 100)
    : 10;

  const skip = (safePage - 1) * safeLimit;

  const where = {
    receiverAgentId: agentId,
    commissionType: "DIRECT" as const,
  };

  const [transactions, total, summary] =
    await Promise.all([
      prisma.commissionTransaction.findMany({
        where,

        skip,
        take: safeLimit,

        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],

        select: {
          id: true,
          commissionType: true,
          saleAmount: true,
          commissionAmount: true,
          percentage: true,
          remarks: true,
          createdAt: true,

          commissionScan: {
            select: {
              id: true,
              saleReference: true,
              scannedAt: true,

              client: {
                select: {
                  id: true,
                  clientName: true,
                  loanAmount: true,
                  term: true,
                  clientStatus: true,
                  in_date: true,
                },
              },
            },
          },
        },
      }),

      prisma.commissionTransaction.count({
        where,
      }),

      prisma.commissionTransaction.aggregate({
        where,
        _sum: {
          saleAmount: true,
          commissionAmount: true,
        },
      }),
    ]);

  const data = transactions.map((transaction) => {
    const scan = transaction.commissionScan;
    const client = scan.client;

    return {
      id: transaction.id,

      saleReference: scan.saleReference,

      clientId: client.id,
      clientName: client.clientName,

      loanAmount:
        client.loanAmount === null
          ? null
          : Number(client.loanAmount),

      term: client.term,

      clientStatus: client.clientStatus,

      clientDate: client.in_date,

      scannedAt: scan.scannedAt,

      saleAmount: Number(transaction.saleAmount),

      commissionAmount:
        Number(transaction.commissionAmount),

      percentage:
        transaction.percentage === null
          ? null
          : Number(transaction.percentage),

      remarks: transaction.remarks,

      createdAt: transaction.createdAt,
    };
  });

  return {
    data,

    summary: {
      totalTransactions: total,

      totalSaleAmount:
        Number(summary._sum.saleAmount ?? 0),

      totalCommissionAmount:
        Number(summary._sum.commissionAmount ?? 0),
    },

    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
};