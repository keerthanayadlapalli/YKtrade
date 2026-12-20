-- CreateTable
CREATE TABLE "RevokedToken" (
    "tokenId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RevokedToken_pkey" PRIMARY KEY ("tokenId")
);
