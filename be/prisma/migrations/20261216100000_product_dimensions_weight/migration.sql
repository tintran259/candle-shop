-- Kích thước (chữ tự do) và trọng lượng (gram) của sản phẩm
ALTER TABLE "Product" ADD COLUMN "dimensions" TEXT;
ALTER TABLE "Product" ADD COLUMN "weight" INTEGER;
