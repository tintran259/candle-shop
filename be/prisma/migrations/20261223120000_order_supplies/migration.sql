-- Vật dụng kèm đơn (hộp đóng gói, thiệp…): danh sách mặc định trong Cài đặt + vật dụng của từng đơn
ALTER TABLE "Order" ADD COLUMN "supplies" JSONB;
ALTER TABLE "ShopSettings" ADD COLUMN "orderSupplies" JSONB;
