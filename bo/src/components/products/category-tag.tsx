import { Tag } from "antd";
import { useCategories } from "@/hooks/use-categories";

// Tag danh mục theo cấu hình ở trang Danh mục; danh mục con ghi kèm cha ("Nến thơm › Nến hũ")
export function CategoryTag({ id }: { id?: string }) {
  const { byId, path } = useCategories();
  return (
    <Tag color={(id && byId.get(id)?.color) || "default"} style={{ marginInlineEnd: 0, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis" }}>
      {path(id)}
    </Tag>
  );
}
