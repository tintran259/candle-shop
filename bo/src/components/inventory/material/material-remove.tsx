import { RemoveButton } from "@/components/remove-button";
import { useOrders } from "@/hooks/use-orders";
import type { Usage } from "@/lib/inventory/stock";
import type { Material } from "@/lib/inventory/types";
import { materialBlock } from "@/lib/orders/usage";

// Nút Xóa ở chân drawer Nguyên liệu: đang nằm trong công thức hoặc đơn chưa làm cần tới thì không xóa được, chỉ báo đang dùng ở đâu
export function MaterialRemove({ material, usage, onConfirm }: { material: Material; usage: Usage[]; onConfirm: () => void }) {
  const { orders } = useOrders();
  const names = usage.map((u) => u.label);
  const inRecipe = names.length ? `Đang dùng ở công thức: ${names.slice(0, 5).join(", ")}${names.length > 5 ? ` và ${names.length - 5} mục khác` : ""} — bỏ khỏi công thức trước khi xóa.` : undefined;
  return (
    <RemoveButton
      title={`Xóa “${material.name}” khỏi kho?`}
      description="Xóa cả lịch sử nhập xuất. Không thể hoàn tác."
      blocked={inRecipe ?? materialBlock(orders, material.id)}
      onConfirm={onConfirm}
    />
  );
}
