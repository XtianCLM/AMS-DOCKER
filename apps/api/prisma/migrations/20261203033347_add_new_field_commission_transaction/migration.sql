-- AlterTable
ALTER TABLE "agent_credit_releases" ALTER COLUMN "releasedCredit" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "credit_release_tokens" ALTER COLUMN "releasedCredit" SET DATA TYPE DECIMAL(12,2);
