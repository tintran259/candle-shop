import { DeleteOutlined } from "@ant-design/icons";
import { Button, Popconfirm } from "antd";
import type { Material } from "@/lib/inventory/types";

// Nút Xóa ở chân drawer Nguyên liệu: hỏi lại, báo nếu đang dùng trong công thức / để sản xuất nguyên liệu khác
export function MaterialRemove({ material, usageCount, usedToMake, onConfirm }: { material: Material; usageCount: number; usedToMake: Material[]; onConfirm: () => void }) {
  const warn = [
    usageCount ? `Đang dùng trong công thức của ${usageCount} sản phẩm — khách đặt sẽ không trừ được nguyên liệu này.` : "",
    usedToMake.length ? `Đang dùng để sản xuất ${usedToMake.map((m) => m.name).join(", ")} — xóa thì không sản xuất được nữa.` : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <Popconfirm
      title={`Xóa “${material.name}” khỏi kho?`}
      description={warn || "Xóa cả lịch sử nhập xuất. Không thể hoàn tác."}
      okText="Xóa"
      okButtonProps={{ danger: true }}
      cancelText="Hủy"
      onConfirm={onConfirm}
    >
      <Button danger type="text" icon={<DeleteOutlined />}>
        Xóa
      </Button>
    </Popconfirm>
  );
}
