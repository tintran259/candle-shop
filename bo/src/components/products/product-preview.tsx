import { Flex, Form, Typography } from "antd";
import { CategoryTag } from "@/components/products/category-tag";
import { ConceptTags } from "@/components/products/concept-select";
import type { ProductFormValues } from "@/components/products/product-form";
import { PriceText, ProductBadges, ProductThumb } from "@/components/products/product-view";
import { useCraftConfig } from "@/hooks/use-craft-config";
import { buildSize } from "@/lib/products/build";
import { aromaLevelLabels, sizeLabels } from "@/lib/products/labels";
import { radius } from "@/theme";

// Thẻ xem trước đầu drawer — giống cách sản phẩm hiện trên web, cập nhật theo từng thay đổi
export function ProductPreview() {
  const form = Form.useFormInstance<ProductFormValues>();
  const v = Form.useWatch([], { form, preserve: true }) as ProductFormValues | undefined;
  const { config } = useCraftConfig();
  if (!v) return null;
  // Dung tích hũ đã chọn + cỡ trên web chủ shop chọn
  const capacity = v.build?.selection ? buildSize({ selection: v.build.selection, extras: [] }, config)?.ml : undefined;
  const status = v.active ? "active" : "hidden";

  return (
    <section aria-label="Xem trước" style={{ background: "#fff", borderRadius: radius.card, padding: 20 }}>
      <Flex gap={16} align="center">
        <ProductThumb product={{ images: v.images ?? [], status }} size={88} />
        <Flex vertical gap={6} style={{ minWidth: 0, flex: 1 }}>
          <ProductBadges product={{ isNew: v.isNew, isFeatured: v.isFeatured, status }} />
          <Typography.Title level={4} ellipsis style={{ margin: 0 }}>
            {v.name?.trim() || "Sản phẩm mới"}
          </Typography.Title>
          <Flex gap={6} align="center" wrap>
            <CategoryTag id={v.categoryId} />
            <ConceptTags ids={v.conceptIds} active={v.active} />
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              {[capacity ? `${capacity}ml` : "Chưa chọn hũ", v.size && `cỡ ${sizeLabels[v.size].toLowerCase()}`].filter(Boolean).join(" · ")} · Hương {aromaLevelLabels[v.aromaLevel].toLowerCase()}
              {v.burnTime ? ` · ~${v.burnTime} giờ` : ""}
            </Typography.Text>
          </Flex>
        </Flex>
        <div style={{ flexShrink: 0 }}>
          <PriceText product={{ price: v.price ?? 0, salePrice: v.salePrice ?? undefined }} size={20} />
        </div>
      </Flex>
    </section>
  );
}
