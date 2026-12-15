-- Mã hành chính kèm địa chỉ (docs/pages/address.md)
ALTER TABLE "Order" ADD COLUMN "shippingArea" JSONB;
ALTER TABLE "ShopSettings" ADD COLUMN "senderArea" JSONB;
