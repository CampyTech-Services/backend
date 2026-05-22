-- Add a controlled launch switch for the Student Profile Economy.
CREATE TABLE "app_feature_flag" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "isEnabled" BOOLEAN NOT NULL DEFAULT false,
    "enabledAt" TIMESTAMP(3),
    "disabledAt" TIMESTAMP(3),
    "metadata" JSON,
    "updatedById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_feature_flag_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "app_feature_flag_key_key" ON "app_feature_flag"("key");
CREATE INDEX "app_feature_flag_isEnabled_idx" ON "app_feature_flag"("isEnabled");

ALTER TABLE "app_feature_flag"
ADD CONSTRAINT "app_feature_flag_updatedById_fkey"
FOREIGN KEY ("updatedById") REFERENCES "admin"("id") ON DELETE SET NULL ON UPDATE CASCADE;
