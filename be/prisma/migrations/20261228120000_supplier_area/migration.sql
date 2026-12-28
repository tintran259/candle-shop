-- Mã hành chính của địa chỉ nguồn sỉ (như Order.shippingArea)
ALTER TABLE "Supplier" ADD COLUMN "area" JSONB;
