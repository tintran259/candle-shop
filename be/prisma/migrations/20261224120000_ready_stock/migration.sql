-- Nến có sẵn đã làm mà đơn bị hủy: giữ lại bán, đơn sau lấy trước, không trừ nguyên liệu lần nữa
ALTER TABLE "Product" ADD COLUMN "readyStock" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "OrderItem" ADD COLUMN "fromStock" INTEGER NOT NULL DEFAULT 0;
