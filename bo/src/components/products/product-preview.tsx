import { Flex, Form, Typography } from "antd";
import { CategoryTag } from "@/components/products/category-tag";
import { ConceptTags } from "@/components/products/concept-select";
import type { ProductFormValues } from "@/components/products/product-form";
import { PriceText, ProductBadges, ProductThumb } from "@/components/products/product-view";
import { useInventory } from "@/hooks/use-inventory";
import { radius } from "@/theme";

// Thẻ xem trước đầu drawer — giống cách sản phẩm hiện trên web, cập nhật theo từng thay đổi
export function ProductPreview() {
  const form = Form.useFormInstance<ProductFormValues>();
  // Chỉ lấy các trường hiện trên thẻ (không theo dõi cả form, nhất là ảnh): gõ ở phần Công thức không vẽ lại thẻ
  const v = Form.useWatch(
    (all: ProductFormValues) => ({
      name: all.name,
      image: all.images?.[0],
      active: !!all.active,
      isNew: !!all.isNew,
      isFeatured: !!all.isFeatured,
      categoryId: all.categoryId,
      conceptIds: all.conceptIds,
      scent: all.scent,
      burnTime: all.burnTime,
      weight: all.weight,
      dimensions: all.dimensions,
      price: all.price,
      salePrice: all.salePrice,
      jarId: all.formula?.jarId,
    }),
    { form, preserve: true },
  );
  const { materials } = useInventory();
  // Dung tích hũ trong công thức
  if (!v) return null;
  const capacity = v.jarId ? materials.find((m) => m.id === v.jarId)?.capacity : undefined;
  const status = v.active ? "active" : "hidden";

  return (
    <section aria-label="Xem trước" style={{ background: "#fff", borderRadius: radius.card, padding: 20 }}>
      {/* Giá nằm dưới tên (không chiếm cột bên phải): drawer hẹp / tên danh mục dài không đè lên giá */}
      <Flex gap={16} align="center">
        <ProductThumb product={{ images: v.image ? [v.image] : [], status }} size={88} />
        <Flex vertical gap={6} style={{ minWidth: 0, flex: 1 }}>
          <ProductBadges product={{ isNew: v.isNew, isFeatured: v.isFeatured, status }} />
          <Typography.Title level={4} className="text-ellipsis" style={{ margin: 0 }}>
            {v.name?.trim() || "Sản phẩm mới"}
          </Typography.Title>
          <PriceText product={{ price: v.price ?? 0, salePrice: v.salePrice ?? undefined }} size={18} />
          <Flex gap={6} align="center" wrap style={{ minWidth: 0 }}>
            <CategoryTag id={v.categoryId} />
            <ConceptTags ids={v.conceptIds} active={v.active} />
          </Flex>
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            {capacity ? `${capacity}ml` : "Chưa chọn hũ"}
            {v.scent?.trim() ? ` · ${v.scent.trim()}` : ""}
            {v.burnTime ? ` · ~${v.burnTime} giờ` : ""}
            {v.weight ? ` · ${v.weight} g` : ""}
            {v.dimensions?.trim() ? ` · ${v.dimensions.trim()}` : ""}
          </Typography.Text>
        </Flex>
      </Flex>
    </section>
  );
}
