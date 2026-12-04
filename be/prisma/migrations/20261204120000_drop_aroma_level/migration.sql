-- Bỏ độ thơm (Nhẹ / Vừa / Đậm) của sản phẩm: mùi hương ghi ở Nốt hương (tự điền theo tinh dầu) và mô tả
ALTER TABLE "Product" DROP COLUMN "aromaLevel";

DROP TYPE "AromaLevel";
