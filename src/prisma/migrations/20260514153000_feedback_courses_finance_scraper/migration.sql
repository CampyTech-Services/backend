-- Expand finance into a fuller startup ledger.
CREATE TYPE "FinanceEntryGroup" AS ENUM (
  'REVENUE',
  'SAVINGS',
  'LOANS',
  'PARTNERSHIP_DEALS',
  'STOCKS',
  'REAL_ESTATE',
  'DIVIDENDS',
  'OPERATIONS',
  'TAX',
  'PAYROLL',
  'OTHER'
);

ALTER TABLE "finance_entry"
ADD COLUMN "group" "FinanceEntryGroup" NOT NULL DEFAULT 'REVENUE',
ADD COLUMN "startupName" TEXT,
ADD COLUMN "counterparty" TEXT,
ADD COLUMN "reference" TEXT,
ADD COLUMN "receiptUrl" TEXT,
ADD COLUMN "receiptFileName" TEXT;

CREATE INDEX "finance_entry_group_idx" ON "finance_entry"("group");

-- Collect feature requests and customer feedback from public visitors.
CREATE TYPE "FeedbackStatus" AS ENUM (
  'NEW',
  'UNDER_REVIEW',
  'PLANNED',
  'IN_PROGRESS',
  'SHIPPED',
  'DECLINED'
);

CREATE TYPE "FeedbackPriority" AS ENUM (
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL'
);

CREATE TABLE "feedback" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "useCase" TEXT,
  "category" TEXT,
  "status" "FeedbackStatus" NOT NULL DEFAULT 'NEW',
  "priority" "FeedbackPriority" NOT NULL DEFAULT 'MEDIUM',
  "adminNotes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "feedback_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "feedback_status_idx" ON "feedback"("status");
CREATE INDEX "feedback_priority_idx" ON "feedback"("priority");
CREATE INDEX "feedback_createdAt_idx" ON "feedback"("createdAt");

-- Introduce tech course sales catalog.
CREATE TYPE "CourseStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "CourseLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL_LEVELS');

CREATE TABLE "course" (
  "id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "shortDescription" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "price" DECIMAL(12, 2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'NGN',
  "level" "CourseLevel" NOT NULL DEFAULT 'BEGINNER',
  "duration" TEXT NOT NULL,
  "thumbnailUrl" TEXT,
  "outcomes" JSONB NOT NULL,
  "status" "CourseStatus" NOT NULL DEFAULT 'DRAFT',
  "publishedAt" TIMESTAMP(3),
  "createdById" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "course_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "course_slug_key" ON "course"("slug");
CREATE INDEX "course_status_publishedAt_idx" ON "course"("status", "publishedAt");
CREATE INDEX "course_level_idx" ON "course"("level");
CREATE INDEX "course_createdById_idx" ON "course"("createdById");

ALTER TABLE "course"
ADD CONSTRAINT "course_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "admin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
