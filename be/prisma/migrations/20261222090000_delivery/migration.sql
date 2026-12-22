-- Trang Giao đơn: tọa độ địa chỉ giao / lấy hàng, chuyến giao
ALTER TABLE "Order" ADD COLUMN "shippingGeo" JSONB;
ALTER TABLE "ShopSettings" ADD COLUMN "senderGeo" JSONB;

CREATE TABLE "DeliveryTrip" (
    "id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'planned',
    "start" JSONB NOT NULL,
    "roundTrip" BOOLEAN NOT NULL DEFAULT false,
    "stops" JSONB NOT NULL,
    "distance" INTEGER NOT NULL DEFAULT 0,
    "duration" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "DeliveryTrip_pkey" PRIMARY KEY ("id")
);
