-- Add persistent public view counts and anonymous daily dedupe records.
ALTER TABLE "blog" ADD COLUMN "viewCount" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "blog_view" (
    "id" UUID NOT NULL,
    "blogId" UUID NOT NULL,
    "visitorKey" TEXT NOT NULL,
    "dayKey" TEXT NOT NULL,
    "viewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blog_view_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "blog_view_blogId_visitorKey_dayKey_key" ON "blog_view"("blogId", "visitorKey", "dayKey");
CREATE INDEX "blog_view_blogId_idx" ON "blog_view"("blogId");
CREATE INDEX "blog_view_viewedAt_idx" ON "blog_view"("viewedAt");

ALTER TABLE "blog_view" ADD CONSTRAINT "blog_view_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "blog"("id") ON DELETE CASCADE ON UPDATE CASCADE;
