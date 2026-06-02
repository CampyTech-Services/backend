CREATE TYPE "MarketplaceOrderStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'COMPLETED', 'CANCELLED');

CREATE TYPE "StudentEmailOtpPurpose" AS ENUM ('REGISTER', 'PROFILE_UPDATE');

ALTER TABLE "student_user"
ADD COLUMN "emailVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "emailVerifiedAt" TIMESTAMP(3);

UPDATE "student_user"
SET "emailVerified" = true,
    "emailVerifiedAt" = COALESCE("createdAt", now())
WHERE "emailVerified" = false;

CREATE TABLE "student_email_otp" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "purpose" "StudentEmailOtpPurpose" NOT NULL DEFAULT 'REGISTER',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_email_otp_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "student_saved_blog" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "blogId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_saved_blog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "marketplace_order" (
    "id" UUID NOT NULL,
    "listingId" UUID NOT NULL,
    "buyerId" UUID NOT NULL,
    "sellerId" UUID NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "priceSnapshot" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "status" "MarketplaceOrderStatus" NOT NULL DEFAULT 'PENDING',
    "message" TEXT,
    "contactPhone" TEXT,
    "deliveryAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketplace_order_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "student_user_emailVerified_idx" ON "student_user"("emailVerified");
CREATE INDEX "student_email_otp_email_purpose_idx" ON "student_email_otp"("email", "purpose");
CREATE INDEX "student_email_otp_expiresAt_idx" ON "student_email_otp"("expiresAt");
CREATE INDEX "student_email_otp_consumedAt_idx" ON "student_email_otp"("consumedAt");
CREATE UNIQUE INDEX "student_saved_blog_userId_blogId_key" ON "student_saved_blog"("userId", "blogId");
CREATE INDEX "student_saved_blog_userId_idx" ON "student_saved_blog"("userId");
CREATE INDEX "student_saved_blog_blogId_idx" ON "student_saved_blog"("blogId");
CREATE INDEX "marketplace_order_listingId_idx" ON "marketplace_order"("listingId");
CREATE INDEX "marketplace_order_buyerId_idx" ON "marketplace_order"("buyerId");
CREATE INDEX "marketplace_order_sellerId_idx" ON "marketplace_order"("sellerId");
CREATE INDEX "marketplace_order_status_idx" ON "marketplace_order"("status");

ALTER TABLE "student_saved_blog" ADD CONSTRAINT "student_saved_blog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "student_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "student_saved_blog" ADD CONSTRAINT "student_saved_blog_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "blog"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "marketplace_order" ADD CONSTRAINT "marketplace_order_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "marketplace_listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "marketplace_order" ADD CONSTRAINT "marketplace_order_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "student_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "marketplace_order" ADD CONSTRAINT "marketplace_order_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "student_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
