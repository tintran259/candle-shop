-- Bỏ trang Thủ công (docs/pages/products.md#công-thức): hũ giữ gram sáp đổ + giờ cháy ở Kho (trước nằm trong cấu hình Thủ công), xóa bảng CraftConfig
ALTER TABLE "Material" ADD COLUMN "fill" INTEGER, ADD COLUMN "burnHours" INTEGER;

-- Chép từ các cỡ hũ của cấu hình đã lưu: mỗi cỡ trỏ tới một mã hũ trong Kho
UPDATE "Material" m SET
  "fill" = CASE WHEN jsonb_typeof(s->'grams') = 'number' THEN ROUND((s->>'grams')::numeric)::int END,
  "burnHours" = CASE WHEN jsonb_typeof(s->'burnHours') = 'number' THEN ROUND((s->>'burnHours')::numeric)::int END
FROM "CraftConfig" c,
  jsonb_array_elements(COALESCE(c.config->'steps', '[]'::jsonb)) st,
  jsonb_array_elements(COALESCE(st->'options', '[]'::jsonb)) o,
  jsonb_array_elements(COALESCE(o->'sizes', '[]'::jsonb)) s
WHERE c.id = 'saved' AND st->>'kind' = 'vessel' AND s->>'materialId' = m.id;

DROP TABLE "CraftConfig";
