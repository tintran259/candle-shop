-- Chủ đề bài Cẩm nang do chủ shop thêm ở BO (3 chủ đề có sẵn nằm trong code — be/src/posts/topics.ts)
CREATE TABLE "PostTopic" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PostTopic_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PostTopic_slug_key" ON "PostTopic"("slug");
