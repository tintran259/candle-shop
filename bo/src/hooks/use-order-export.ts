import { useMemo } from "react";
import { useProducts } from "@/hooks/use-products";
import { useScents } from "@/hooks/use-scents";
import { useSettings } from "@/hooks/use-settings";
import { exportOrdersXlsx, ordersSheets } from "@/lib/orders/export";
import type { Order } from "@/lib/orders/types";
import { downloadXlsx } from "@/lib/xlsx";

// Xuất Excel đơn hàng theo mẫu sổ đơn của shop, kèm danh sách chọn lấy từ dữ liệu hiện tại:
// sản phẩm (cả mẫu đang ẩn — đơn cũ vẫn dùng), mùi hương (trang Mùi hương + nốt hương của sản phẩm), đơn vị vận chuyển (Cài đặt), % cọc mặc định.
// File mẫu = cùng định dạng, chưa có dòng nào — điền rồi Nhập Excel
export function useOrderExport() {
  const { products } = useProducts();
  const { scents } = useScents();
  const { settings } = useSettings();
  return useMemo(() => {
    const info = new Map(products.map((p) => [p.id, { name: p.name, scent: p.scent }]));
    const lists = {
      products: products.map((p) => p.name),
      scents: [...scents.map((s) => s.name), ...products.flatMap((p) => p.scent?.split(/[,;]/) ?? [])],
      carriers: settings.carriers.filter((c) => c.enabled).map((c) => c.name),
      depositPercent: settings.depositPercent,
    };
    return {
      exportXlsx: (orders: Order[]) => exportOrdersXlsx(orders, info, lists),
      exportTemplate: () => downloadXlsx("mau-don-hang", ordersSheets([], info, lists)),
    };
  }, [products, scents, settings]);
}
