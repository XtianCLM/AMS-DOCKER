-- CreateEnum
CREATE TYPE "AgentRegistrationAction" AS ENUM ('AUTO_APPROVED', 'PENDING_APPROVAL', 'MANUALLY_APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AgentRegistrationReason" AS ENUM ('WITHIN_BRANCH_LIMIT', 'L1_BRANCH_LIMIT_REACHED', 'APPROVAL_NOT_REQUIRED', 'ADMIN_APPROVAL', 'ADMIN_REJECTION');

-- CreateTable
CREATE TABLE "agent_registration_logs" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "agentLevel" "AgentLevel" NOT NULL,
    "action" "AgentRegistrationAction" NOT NULL,
    "reason" "AgentRegistrationReason" NOT NULL,
    "description" TEXT NOT NULL,
    "previousStatus" "AgentStatus",
    "newStatus" "AgentStatus" NOT NULL,
    "l1AgentCount" INTEGER,
    "l1AgentLimit" INTEGER,
    "performedById" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "agent_registration_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "agent_registration_logs_agentId_createdAt_idx" ON "agent_registration_logs"("agentId", "createdAt");

-- CreateIndex
CREATE INDEX "agent_registration_logs_branchId_idx" ON "agent_registration_logs"("branchId");

-- CreateIndex
CREATE INDEX "agent_registration_logs_action_idx" ON "agent_registration_logs"("action");

-- CreateIndex
CREATE INDEX "agent_registration_logs_performedById_idx" ON "agent_registration_logs"("performedById");

-- AddForeignKey
ALTER TABLE "agent_registration_logs" ADD CONSTRAINT "agent_registration_logs_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "agents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agent_registration_logs" ADD CONSTRAINT "agent_registration_logs_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("branchCode") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agent_registration_logs" ADD CONSTRAINT "agent_registration_logs_performedById_fkey" FOREIGN KEY ("performedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
