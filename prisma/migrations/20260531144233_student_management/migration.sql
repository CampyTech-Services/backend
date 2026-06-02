-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "FinanceEntryGroup" ADD VALUE 'INVESTMENTS';
ALTER TYPE "FinanceEntryGroup" ADD VALUE 'INFRASTRUCTURE';
ALTER TYPE "FinanceEntryGroup" ADD VALUE 'EQUITY';

-- AlterTable
ALTER TABLE "student_course_enrollment" ADD COLUMN     "financeEntryId" UUID;

-- AddForeignKey
ALTER TABLE "student_course_enrollment" ADD CONSTRAINT "student_course_enrollment_financeEntryId_fkey" FOREIGN KEY ("financeEntryId") REFERENCES "finance_entry"("id") ON DELETE SET NULL ON UPDATE CASCADE;
