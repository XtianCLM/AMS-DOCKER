-- CreateTable
CREATE TABLE "commission_term_rules" (
    "id" TEXT NOT NULL,
    "commissionRuleId" TEXT NOT NULL,
    "minTerm" INTEGER NOT NULL,
    "maxTerm" INTEGER NOT NULL,
    "minimumAmount" DECIMAL(12,2) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "commission_term_rules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "commission_term_rules_commissionRuleId_isActive_idx" ON "commission_term_rules"("commissionRuleId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "commission_term_rules_commissionRuleId_minTerm_maxTerm_key" ON "commission_term_rules"("commissionRuleId", "minTerm", "maxTerm");

-- AddForeignKey
ALTER TABLE "commission_term_rules" ADD CONSTRAINT "commission_term_rules_commissionRuleId_fkey" FOREIGN KEY ("commissionRuleId") REFERENCES "commission_rules"("id") ON DELETE CASCADE ON UPDATE CASCADE;
