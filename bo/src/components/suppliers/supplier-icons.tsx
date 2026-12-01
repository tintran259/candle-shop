import { BankOutlined, BgColorsOutlined, ExperimentOutlined, FireOutlined, GiftOutlined, GlobalOutlined, InboxOutlined, PhoneOutlined, ShopOutlined, TruckOutlined } from "@ant-design/icons";
import type { ReactNode } from "react";
import type { SupplierIcon } from "@/lib/suppliers/types";

// Icon có sẵn cho nguồn sỉ không có ảnh — tên + nhãn (đọc cho trình đọc màn hình, chú thích khi chọn)
export const supplierIcons: Record<SupplierIcon, { icon: ReactNode; label: string }> = {
  shop: { icon: <ShopOutlined />, label: "Cửa hàng" },
  truck: { icon: <TruckOutlined />, label: "Giao hàng" },
  factory: { icon: <BankOutlined />, label: "Xưởng / nhà máy" },
  inbox: { icon: <InboxOutlined />, label: "Bao bì, hũ" },
  experiment: { icon: <ExperimentOutlined />, label: "Hương liệu, hóa chất" },
  fire: { icon: <FireOutlined />, label: "Bấc, sáp" },
  color: { icon: <BgColorsOutlined />, label: "Màu" },
  gift: { icon: <GiftOutlined />, label: "Quà tặng, phụ kiện" },
  global: { icon: <GlobalOutlined />, label: "Web, sàn online" },
  phone: { icon: <PhoneOutlined />, label: "Liên hệ" },
};
