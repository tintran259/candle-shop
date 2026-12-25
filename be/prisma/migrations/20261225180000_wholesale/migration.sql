-- Đơn sỉ: % chiết khấu sỉ của đơn (NULL = đơn lẻ); dòng nguyên liệu bán lại có đơn vị bán ("kg" | "100 ml" | "cái")
ALTER TABLE "Order" ADD COLUMN "wholesale" INTEGER;
ALTER TABLE "OrderItem" ADD COLUMN "unit" TEXT;
