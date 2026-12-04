import { Button, Col, Form, Input, InputNumber, Radio, Row, Select, Typography } from "antd";
import { Link } from "react-router";
import { FormSection } from "@/components/form/form-section";
import { MoneyInput } from "@/components/money-input";
import { ConceptSelect } from "@/components/products/concept-select";
import { PriceCheckLine } from "@/components/products/product-price";
import { cleanBuild, type ProductFormValues } from "@/components/products/product-form";
import { slugify } from "@/lib/craft/groups";
import { useCategories } from "@/hooks/use-categories";
import { useCraftConfig } from "@/hooks/use-craft-config";
import { useInventory } from "@/hooks/use-inventory";
import { toMap } from "@/lib/inventory/stock";
import { buildCapacity, sizeFromCapacity } from "@/lib/products/build";
import { aromaLevelLabels, discountPercent, sizeLabels, toOptions } from "@/lib/products/labels";

// Các khối của drawer sản phẩm (product-drawer.tsx), tách riêng cho gọn

// Giá bán, giá giảm (% giảm), so với giá vốn
export function ProductPriceSection() {
  const form = Form.useFormInstance();
  const price = Form.useWatch("price", form) ?? 0;
  const salePrice = Form.useWatch("salePrice", form);
  const off = discountPercent({ price, salePrice: salePrice ?? undefined });
  return (
    <FormSection title="Giá" description="Để trống giá giảm nếu không khuyến mãi. Giá vốn tính theo nguyên liệu đã chọn.">
      <Row gutter={16}>
        <Col span={12}>
          <Form.Item name="price" label="Giá bán" rules={[{ required: true, type: "number", min: 1000, message: "Nhập giá bán." }]} style={{ marginBottom: 0 }}>
            <MoneyInput />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item
            name="salePrice"
            label="Giá giảm"
            dependencies={["price"]}
            extra={off ? `Giảm ${off}% so với giá bán` : undefined}
            rules={[
              ({ getFieldValue }) => ({
                validator: (_, v?: number | null) => (!v || v < getFieldValue("price") ? Promise.resolve() : Promise.reject(new Error("Giá giảm phải thấp hơn giá bán."))),
              }),
            ]}
            style={{ marginBottom: 0 }}
          >
            <MoneyInput placeholder="Không giảm" />
          </Form.Item>
        </Col>
      </Row>
      <PriceCheckLine />
    </FormSection>
  );
}

// Cỡ trên web (bộ lọc Nhỏ / Vừa / Lớn): chủ shop tự chọn; gợi ý theo dung tích hũ đã chọn ở phần Nguyên liệu
function SizeField() {
  const form = Form.useFormInstance<ProductFormValues>();
  const build = Form.useWatch("build", form);
  const size = Form.useWatch("size", form);
  const { config } = useCraftConfig();
  const { materials } = useInventory();
  const capacity = build ? buildCapacity(cleanBuild(build), config, toMap(materials)) : undefined;
  const hint = capacity ? sizeFromCapacity(capacity) : undefined;
  return (
    <Form.Item
      name="size"
      label="Kích cỡ trên web"
      rules={[{ required: true, message: "Chọn kích cỡ." }]}
      extra={
        hint ? (
          <>
            Gợi ý theo hũ {capacity}ml: {sizeLabels[hint]}
            {hint !== size && (
              <Button type="link" size="small" style={{ paddingInline: 6, height: "auto" }} onClick={() => form.setFieldValue("size", hint)}>
                Dùng gợi ý
              </Button>
            )}
          </>
        ) : (
          "Khách lọc theo cỡ này trên web."
        )
      }
    >
      <Radio.Group optionType="button" options={toOptions(sizeLabels)} />
    </Form.Item>
  );
}

// Danh mục, concept, kích cỡ, độ thơm, nốt hương, thời gian cháy
export function ProductClassifySection() {
  const categories = useCategories();
  return (
    <FormSection title="Phân loại & đặc tính" description="Dùng cho bộ lọc trên web và thông tin trang chi tiết. Loại sáp và thời gian cháy (nếu để trống) tự lấy theo hũ và sáp ở trên.">
      <Form.Item
        name="categoryId"
        label="Danh mục"
        extra={
          <>
            Thêm, sửa danh mục ở trang <Link to="/categories">Danh mục</Link>.
          </>
        }
        rules={[{ required: true, message: "Chọn danh mục." }]}
      >
        <Select
          showSearch
          // Tìm không phân biệt dấu, theo cả tên cha
          filterOption={(input, option) => slugify(String(option?.label ?? "")).includes(slugify(input))}
          placeholder="Chọn danh mục"
          // Cha trước, con ngay dưới cha. label (ô đã chọn + tìm kiếm) ghi kèm tên cha; danh sách thả xuống: con thụt vào, chỉ ghi tên con
          options={categories.tree.map((c) => {
            const hidden = c.hidden || (!!c.parentId && !!categories.byId.get(c.parentId)?.hidden);
            const label = categories.path(c.id);
            const suffix = hidden ? " (đang ẩn trên web)" : "";
            return { value: c.id, label: label + suffix, short: c.name.vi + suffix, child: !!c.parentId };
          })}
          optionRender={({ data }) =>
            data.child ? (
              <span style={{ paddingInlineStart: 16 }}>
                <Typography.Text type="secondary" aria-hidden>
                  ↳{" "}
                </Typography.Text>
                {data.short}
              </span>
            ) : (
              data.label
            )
          }
        />
      </Form.Item>
      <Form.Item
        name="conceptIds"
        label="Concept"
        extra={
          <>
            Dịp lễ / bộ sưu tập (Noel, Tết…) — không bắt buộc, chọn được nhiều. Thêm, sửa ở trang <Link to="/concepts">Concept</Link>.
          </>
        }
      >
        <ConceptSelect />
      </Form.Item>
      <Row gutter={16}>
        <Col xs={24} sm={12}>
          <SizeField />
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="aromaLevel" label="Độ thơm">
            <Radio.Group optionType="button" options={toOptions(aromaLevelLabels)} />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="scent" label="Nốt hương">
            <Input placeholder="VD: Hoa nhài, xạ hương trắng" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="burnTime" label="Thời gian cháy" style={{ marginBottom: 0 }}>
            <InputNumber min={1} precision={0} suffix="giờ" placeholder="Chưa đo" style={{ width: "100%" }} />
          </Form.Item>
        </Col>
      </Row>
    </FormSection>
  );
}
