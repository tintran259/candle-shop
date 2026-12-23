import { Avatar, Badge, Flex, Tag, Typography } from "antd";
import { unitLabel } from "@/lib/units";
import { formatNumber } from "@/lib/format";
import { levelMeta, materialLevel } from "@/lib/inventory/stock";
import type { Material } from "@/lib/inventory/types";
import { imageUrl } from "@/lib/image";

// Ảnh chính nếu có, không thì ô màu (hoặc sọc khi không có màu)
export function MaterialAvatar({ item, swatch = true }: { item: Pick<Material, "images" | "swatch">; swatch?: boolean }) {
  const count = item.images?.length ?? 0;
  if (count) {
    return (
      <Badge count={count > 1 ? count : 0} size="small" color="#0c0d12" offset={[-2, 34]}>
        <Avatar shape="square" size={40} src={imageUrl(item.images![0], 40)} alt="" />
      </Badge>
    );
  }
  if (!swatch) return null;
  return (
    <Avatar
      shape="square"
      size={40}
      style={{
        background: item.swatch ?? "repeating-linear-gradient(45deg,#efe4dc 0 4px,#fdfbf7 4px 8px)",
        border: "1px solid #f0f0f0",
      }}
    />
  );
}

// Số tồn + nhãn mức tồn của một nguyên liệu
export function MaterialStock({ material }: { material: Material }) {
  const level = materialLevel(material);
  if (level === "untracked") return <Typography.Text type="secondary">Không theo dõi</Typography.Text>;
  return (
    <Flex vertical align="flex-start" gap={4}>
      <Typography.Text strong className="tabular" style={{ whiteSpace: "nowrap" }}>
        {formatNumber(material.stock)} {unitLabel[material.unit]}
      </Typography.Text>
      {level !== "ok" && <Tag color={levelMeta[level].color}>{levelMeta[level].label}</Tag>}
    </Flex>
  );
}
