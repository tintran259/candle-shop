-- Bỏ "Hậu trường" (studio) khỏi chủ đề có sẵn của Cẩm nang (be/src/posts/topics.ts). Bài đang dùng thì giữ chủ đề dưới dạng chủ đề đã thêm
-- (bài không mất chủ đề; chuyển bài sang chủ đề khác rồi xóa được ở BO)
INSERT INTO "PostTopic" ("id", "name", "slug")
SELECT 'studio', 'Hậu trường', 'hau-truong'
WHERE EXISTS (SELECT 1 FROM "Post" WHERE "topic" = 'studio')
ON CONFLICT DO NOTHING;
