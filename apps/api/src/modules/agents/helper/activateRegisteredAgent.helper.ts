import { AgentStatus, NotificationType } from "../../../../generated/prisma";
import prisma from "../../../lib/prisma";

type AgentTransaction = Parameters<
  Parameters<typeof prisma.$transaction>[0]
>[0];

export const activateRegisteredAgent = async (
  tx: AgentTransaction,
  agentId: string,
  temporaryPasswordHash: string,
  now: Date
) => {
  // ==========================================
  // 1. MAINTENANCE CYCLE CONFIGURATION
  // ==========================================

  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const currentDay = now.getDate();

  const isGracePeriod = currentDay > 12;

  const cycleStartDate = new Date(
    currentYear,
    currentMonth - 1,
    1
  );

  const cycleEndDate = new Date(
    currentYear,
    currentMonth,
    0,
    23,
    59,
    59
  );

  // ==========================================
  // 2. ACTIVATE AGENT
  // ==========================================

  const agent = await tx.agent.update({
    where: {
      id: agentId,
    },

    data: {
      status: AgentStatus.ACTIVE,
    },
  });

  let isNewUserAccount = false;

  // ==========================================
  // 3. CREATE USER ACCOUNT FOR L1 AND L2
  // ==========================================

  if (["L1", "L2"].includes(agent.level)) {
    const [
      existingUserByAgent,
      existingUserByEmail,
      existingUserByUsername,
    ] = await Promise.all([
      tx.user.findUnique({
        where: {
          agentId: agent.id,
        },
      }),

      agent.email
        ? tx.user.findUnique({
            where: {
              email: agent.email,
            },
          })
        : Promise.resolve(null),

      agent.username
        ? tx.user.findUnique({
            where: {
              username: agent.username,
            },
          })
        : Promise.resolve(null),
    ]);

    // ========================================
    // EXISTING USER ACCOUNT
    // ========================================

    if (existingUserByAgent) {
      await tx.user.update({
        where: {
          id: existingUserByAgent.id,
        },

        data: {
          isActive: true,
        },
      });
    }

    // ========================================
    // CREATE NEW USER ACCOUNT
    // ========================================

    else {
      if (existingUserByEmail) {
        throw new Error(
          `EMAIL_ALREADY_IN_USE:${agent.email}`
        );
      }

      if (existingUserByUsername) {
        throw new Error(
          `USERNAME_ALREADY_IN_USE:${agent.username}`
        );
      }

      const agentRole = await tx.role.findUnique({
        where: {
          name: "AGENT_ACC",
        },
      });

      if (!agentRole) {
        throw new Error(
          "AGENT_ACC role not found"
        );
      }

      await tx.user.create({
        data: {
          email: agent.email,

          name: agent.fullName,

          username: agent.username,

          password: temporaryPasswordHash,

          isActive: true,

          agentId: agent.id,

          roles: {
            create: [
              {
                roleId: agentRole.id,
              },
            ],
          },
        },
      });

      isNewUserAccount = true;
    }
  }

  // ==========================================
  // 4. CHECK EXISTING MAINTENANCE CYCLE
  // ==========================================

  const existingCycle =
    await tx.agentMaintenanceCycle.findFirst({
      where: {
        agentId: agent.id,

        cycleMonth: currentMonth,

        cycleYear: currentYear,
      },
    });

  // ==========================================
  // 5. CREATE MAINTENANCE CYCLE
  // ==========================================

  if (!existingCycle) {
    await tx.agentMaintenanceCycle.create({
      data: {
        agentId: agent.id,

        cycleMonth: currentMonth,

        cycleYear: currentYear,

        cycleStartDate,

        cycleEndDate,

        requiredSales:
          isGracePeriod ? 0 : 1,

        completedSales: 0,

        remainingSales:
          isGracePeriod ? 0 : 1,

        isCompleted: isGracePeriod,

        isFirstCycle: true,

        status: isGracePeriod
          ? "GRACE"
          : "ACTIVE",
      },
    });
  }

  // ==========================================
  // 6. CREATE AGENT NOTIFICATION
  // ==========================================

  await tx.agentNotification.create({
    data: {
      agentId: agent.id,

      type: NotificationType.AGENT_REGISTRATION,

      title: "ACCOUNT APPROVED",

      message: isGracePeriod
        ? "Your agent registration has been approved. Your account is currently under grace period. Your first active maintenance cycle will start next month."
        : "Your agent registration has been approved. Your account is now active and ready to begin processing sales.",
    },
  });

  // ==========================================
  // 7. RETURN ACTIVATION RESULT
  // ==========================================

  return {
    agent,

    isGracePeriod,

    isNewUserAccount,

    phone:
      agent.telephone ||
      agent.SecondaryTel ||
      null,
  };
};