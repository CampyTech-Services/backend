-- Add blog display dates and source tracking for imported drafts.
ALTER TABLE "blog"
ADD COLUMN "publishedAt" TIMESTAMP(3),
ADD COLUMN "sourceUrl" TEXT,
ADD COLUMN "sourceName" TEXT;

CREATE UNIQUE INDEX "blog_sourceUrl_key" ON "blog"("sourceUrl");
CREATE INDEX "blog_status_publishedAt_idx" ON "blog"("status", "publishedAt");

-- Add super-admin finance ledger records.
CREATE TYPE "FinanceEntryType" AS ENUM ('INCOME', 'EXPENSE');
CREATE TYPE "FinanceEntryStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED');

CREATE TABLE "finance_entry" (
  "id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "type" "FinanceEntryType" NOT NULL,
  "amount" DECIMAL(12, 2) NOT NULL,
  "category" TEXT,
  "status" "FinanceEntryStatus" NOT NULL DEFAULT 'CONFIRMED',
  "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdById" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "finance_entry_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "finance_entry_type_idx" ON "finance_entry"("type");
CREATE INDEX "finance_entry_status_idx" ON "finance_entry"("status");
CREATE INDEX "finance_entry_occurredAt_idx" ON "finance_entry"("occurredAt");
CREATE INDEX "finance_entry_createdById_idx" ON "finance_entry"("createdById");

ALTER TABLE "finance_entry"
ADD CONSTRAINT "finance_entry_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "admin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
