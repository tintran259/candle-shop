-- Đơn thử: giữ lịch sử nhưng không tính vào doanh thu, báo cáo, số liệu khách / sản phẩm
ALTER TABLE "Order" ADD COLUMN "isTest" BOOLEAN NOT NULL DEFAULT false;
