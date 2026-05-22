-- CreateEnum
CREATE TYPE "PaymentProvider" AS ENUM ('SQUAD');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'INITIATED', 'PAID', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PaymentProductType" AS ENUM ('CONSULTATION', 'COURSE', 'ADMISSION_REPORT', 'MARKETPLACE', 'FEATURED_OPPORTUNITY', 'SPONSORSHIP', 'OTHER');

-- CreateTable
CREATE TABLE "payment_transaction" (
    "id" UUID NOT NULL,
    "provider" "PaymentProvider" NOT NULL DEFAULT 'SQUAD',
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "reference" TEXT NOT NULL,
    "productType" "PaymentProductType" NOT NULL,
    "productId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "customerName" TEXT,
    "customerEmail" TEXT NOT NULL,
    "customerPhone" TEXT,
    "checkoutUrl" TEXT,
    "providerRaw" JSONB,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_transaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "payment_transaction_reference_key" ON "payment_transaction"("reference");

-- CreateIndex
CREATE INDEX "payment_transaction_status_idx" ON "payment_transaction"("status");

-- CreateIndex
CREATE INDEX "payment_transaction_productType_idx" ON "payment_transaction"("productType");

-- CreateIndex
CREATE INDEX "payment_transaction_customerEmail_idx" ON "payment_transaction"("customerEmail");
