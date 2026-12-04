/*
  Warnings:

  - The values [PARTIALLY_PAID] on the enum `CommissionPaymentStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `paidAmount` on the `commission_transactions` table. All the data in the column will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "CommissionPaymentStatus_new" AS ENUM ('UNPAID', 'PAID');
ALTER TABLE "public"."commission_transactions" ALTER COLUMN "paymentStatus" DROP DEFAULT;
ALTER TABLE "commission_transactions" ALTER COLUMN "paymentStatus" TYPE "CommissionPaymentStatus_new" USING ("paymentStatus"::text::"CommissionPaymentStatus_new");
ALTER TYPE "CommissionPaymentStatus" RENAME TO "CommissionPaymentStatus_old";
ALTER TYPE "CommissionPaymentStatus_new" RENAME TO "CommissionPaymentStatus";
DROP TYPE "public"."CommissionPaymentStatus_old";
ALTER TABLE "commission_transactions" ALTER COLUMN "paymentStatus" SET DEFAULT 'UNPAID';
COMMIT;

-- DropIndex
DROP INDEX "commission_transactions_receiverAgentId_paymentStatus_creat_idx";

-- AlterTable
ALTER TABLE "commission_transactions" DROP COLUMN "paidAmount";

-- CreateIndex
CREATE INDEX "commission_transactions_receiverAgentId_commissionType_paym_idx" ON "commission_transactions"("receiverAgentId", "commissionType", "paymentStatus", "createdAt");
