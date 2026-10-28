-- CreateTable
CREATE TABLE "credit_release_tokens" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "releasedCredit" INTEGER NOT NULL,
    "processedById" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credit_release_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "credit_release_tokens_tokenHash_key" ON "credit_release_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX "credit_release_tokens_agentId_idx" ON "credit_release_tokens"("agentId");
