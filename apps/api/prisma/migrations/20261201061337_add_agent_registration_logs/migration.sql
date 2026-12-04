-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AgentRegistrationReason" ADD VALUE 'WITHIN_DOWNLINE_LIMIT';
ALTER TYPE "AgentRegistrationReason" ADD VALUE 'L2_DOWNLINE_LIMIT_REACHED';
ALTER TYPE "AgentRegistrationReason" ADD VALUE 'L3_DOWNLINE_LIMIT_REACHED';

-- AlterTable
ALTER TABLE "agent_registration_logs" ADD COLUMN     "downlineCount" INTEGER,
ADD COLUMN     "downlineLimit" INTEGER,
ADD COLUMN     "parentAgentId" TEXT;
