-- AlterTable
ALTER TABLE "agent_credit_releases" ADD COLUMN     "endDate" TIMESTAMP(3),
ADD COLUMN     "startDate" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "commission_transactions" ADD COLUMN     "creditReleaseId" TEXT;

-- AlterTable
ALTER TABLE "credit_release_tokens" ADD COLUMN     "endDate" TIMESTAMP(3),
ADD COLUMN     "startDate" TIMESTAMP(3),
ADD COLUMN     "transactionIds" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateIndex
CREATE INDEX "commission_transactions_creditReleaseId_idx" ON "commission_transactions"("creditReleaseId");

-- AddForeignKey
ALTER TABLE "commission_transactions" ADD CONSTRAINT "commission_transactions_creditReleaseId_fkey" FOREIGN KEY ("creditReleaseId") REFERENCES "agent_credit_releases"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
