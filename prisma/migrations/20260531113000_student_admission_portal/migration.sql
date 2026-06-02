-- CreateEnum
CREATE TYPE "StudentProfileStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AdmissionProcessingStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'IN_REVIEW', 'DOCUMENTS_REQUIRED', 'PROCESSING', 'OFFER_SECURED', 'REJECTED', 'CLOSED');

-- CreateEnum
CREATE TYPE "CourseEnrollmentStatus" AS ENUM ('ENROLLED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "MarketplaceListingStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'ACTIVE', 'REJECTED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ConsultationBookingStatus" AS ENUM ('NEW', 'CONTACTED', 'PAID', 'CLOSED', 'CANCELLED');

-- CreateTable
CREATE TABLE "student_user" (
    "id" UUID NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "password" TEXT NOT NULL,
    "schoolName" TEXT,
    "course" TEXT,
    "stateOfOrigin" TEXT,
    "lga" TEXT,
    "homeAddress" TEXT,
    "contactAddress" TEXT,
    "waecResults" TEXT,
    "passportUrl" TEXT,
    "profileStatus" "StudentProfileStatus" NOT NULL DEFAULT 'PENDING',
    "adminNotes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_application" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "surname" TEXT NOT NULL,
    "otherNames" TEXT NOT NULL,
    "stateOfOrigin" TEXT NOT NULL,
    "lga" TEXT NOT NULL,
    "homeAddress" TEXT NOT NULL,
    "contactAddress" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "schoolName" TEXT NOT NULL,
    "course" TEXT NOT NULL,
    "waecResults" TEXT NOT NULL,
    "jambScore" INTEGER,
    "passportUrl" TEXT,
    "guardianName" TEXT NOT NULL,
    "guardianPhone" TEXT NOT NULL,
    "guardianAddress" TEXT NOT NULL,
    "guardianEmail" TEXT NOT NULL,
    "guardianStateOrigin" TEXT NOT NULL,
    "guardianLga" TEXT NOT NULL,
    "guardianRelationship" TEXT NOT NULL,
    "nextOfKinName" TEXT NOT NULL,
    "nextOfKinPhone" TEXT NOT NULL,
    "nextOfKinAddress" TEXT NOT NULL,
    "nextOfKinEmail" TEXT NOT NULL,
    "nextOfKinStateOrigin" TEXT NOT NULL,
    "nextOfKinLga" TEXT NOT NULL,
    "nextOfKinRelationship" TEXT NOT NULL,
    "status" "AdmissionProcessingStatus" NOT NULL DEFAULT 'SUBMITTED',
    "adminNotes" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admission_application_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_course_enrollment" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "courseId" UUID NOT NULL,
    "status" "CourseEnrollmentStatus" NOT NULL DEFAULT 'ENROLLED',
    "enrolledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_course_enrollment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketplace_listing" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "price" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "resourceUrl" TEXT,
    "status" "MarketplaceListingStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "adminNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketplace_listing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consultation_booking" (
    "id" UUID NOT NULL,
    "userId" UUID,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "courseSchool" TEXT NOT NULL,
    "waecResults" TEXT NOT NULL,
    "jambScore" INTEGER,
    "status" "ConsultationBookingStatus" NOT NULL DEFAULT 'NEW',
    "adminNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "consultation_booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_email_message" (
    "id" UUID NOT NULL,
    "studentId" UUID,
    "sentById" UUID,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "provider" TEXT,
    "status" TEXT NOT NULL DEFAULT 'SENT',
    "metadata" JSON,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_email_message_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "payment_transaction" ADD COLUMN "studentUserId" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "student_user_email_key" ON "student_user"("email");
CREATE INDEX "student_user_profileStatus_idx" ON "student_user"("profileStatus");
CREATE INDEX "student_user_schoolName_idx" ON "student_user"("schoolName");
CREATE INDEX "student_user_course_idx" ON "student_user"("course");
CREATE INDEX "admission_application_userId_idx" ON "admission_application"("userId");
CREATE INDEX "admission_application_status_idx" ON "admission_application"("status");
CREATE INDEX "admission_application_schoolName_idx" ON "admission_application"("schoolName");
CREATE INDEX "admission_application_course_idx" ON "admission_application"("course");
CREATE UNIQUE INDEX "student_course_enrollment_userId_courseId_key" ON "student_course_enrollment"("userId", "courseId");
CREATE INDEX "student_course_enrollment_userId_idx" ON "student_course_enrollment"("userId");
CREATE INDEX "student_course_enrollment_courseId_idx" ON "student_course_enrollment"("courseId");
CREATE INDEX "student_course_enrollment_status_idx" ON "student_course_enrollment"("status");
CREATE INDEX "marketplace_listing_userId_idx" ON "marketplace_listing"("userId");
CREATE INDEX "marketplace_listing_status_idx" ON "marketplace_listing"("status");
CREATE INDEX "marketplace_listing_price_idx" ON "marketplace_listing"("price");
CREATE INDEX "consultation_booking_userId_idx" ON "consultation_booking"("userId");
CREATE INDEX "consultation_booking_status_idx" ON "consultation_booking"("status");
CREATE INDEX "consultation_booking_email_idx" ON "consultation_booking"("email");
CREATE INDEX "student_email_message_studentId_idx" ON "student_email_message"("studentId");
CREATE INDEX "student_email_message_sentById_idx" ON "student_email_message"("sentById");
CREATE INDEX "student_email_message_sentAt_idx" ON "student_email_message"("sentAt");
CREATE INDEX "payment_transaction_studentUserId_idx" ON "payment_transaction"("studentUserId");

-- AddForeignKey
ALTER TABLE "admission_application" ADD CONSTRAINT "admission_application_userId_fkey" FOREIGN KEY ("userId") REFERENCES "student_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "student_course_enrollment" ADD CONSTRAINT "student_course_enrollment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "student_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "student_course_enrollment" ADD CONSTRAINT "student_course_enrollment_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "marketplace_listing" ADD CONSTRAINT "marketplace_listing_userId_fkey" FOREIGN KEY ("userId") REFERENCES "student_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "consultation_booking" ADD CONSTRAINT "consultation_booking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "student_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "student_email_message" ADD CONSTRAINT "student_email_message_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "student_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "student_email_message" ADD CONSTRAINT "student_email_message_sentById_fkey" FOREIGN KEY ("sentById") REFERENCES "admin"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "payment_transaction" ADD CONSTRAINT "payment_transaction_studentUserId_fkey" FOREIGN KEY ("studentUserId") REFERENCES "student_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
