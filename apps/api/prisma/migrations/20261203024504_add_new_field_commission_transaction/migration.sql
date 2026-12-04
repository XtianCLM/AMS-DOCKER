-- CreateEnum
CREATE TYPE "CommissionPaymentStatus" AS ENUM ('UNPAID', 'PARTIALLY_PAID', 'PAID');

-- AlterTable
ALTER TABLE "commission_transactions" ADD COLUMN     "paidAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "paidAt" TIMESTAMP(3),
ADD COLUMN     "paymentStatus" "CommissionPaymentStatus" NOT NULL DEFAULT 'UNPAID';

-- CreateIndex
CREATE INDEX "commission_transactions_receiverAgentId_paymentStatus_creat_idx" ON "commission_transactions"("receiverAgentId", "paymentStatus", "createdAt");
