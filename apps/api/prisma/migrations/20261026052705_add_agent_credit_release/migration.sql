-- CreateTable
CREATE TABLE "agent_credit_releases" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "agentName" VARCHAR(150) NOT NULL,
    "releasedCredit" INTEGER NOT NULL,
    "receiptImg" TEXT NOT NULL,
    "processedById" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agent_credit_releases_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "agent_credit_releases_agentId_idx" ON "agent_credit_releases"("agentId");

-- CreateIndex
CREATE INDEX "agent_credit_releases_processedById_idx" ON "agent_credit_releases"("processedById");

-- AddForeignKey
ALTER TABLE "agent_credit_releases" ADD CONSTRAINT "agent_credit_releases_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "agents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agent_credit_releases" ADD CONSTRAINT "agent_credit_releases_processedById_fkey" FOREIGN KEY ("processedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
