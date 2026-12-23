import { Button, Col, Form, Input, InputNumber, Row, Select, Typography } from "antd";
import { useDeferredValue, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router";
import { FormSection } from "@/components/form/form-section";
import { MoneyInput } from "@/components/money-input";
import { ConceptSelect } from "@/components/products/concept-select";
import { PriceCheckLine } from "@/components/products/product-price";
import type { ProductFormValues } from "@/components/products/product-form";
import { slugify } from "@/lib/slug";
import { useCategories } from "@/hooks/use-categories";
import { useInventory } from "@/hooks/use-inventory";
import { scentOf } from "@/lib/formula";
import { toMap } from "@/lib/inventory/stock";
import { discountPercent } from "@/lib/products/labels";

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

// Nốt hương: tự điền tên tinh dầu đã chọn ở phần Công thức; chủ shop sửa tay thì giữ chữ đã sửa (tới khi bấm "Dùng tên tinh dầu")
function ScentField() {
  const form = Form.useFormInstance<ProductFormValues>();
  const formula = useDeferredValue(Form.useWatch("formula", form));
  const scent = Form.useWatch("scent", form);
  const { materials } = useInventory();
  const map = useMemo(() => toMap(materials), [materials]);
  const auto = useMemo(() => (formula ? scentOf(formula, map) : undefined), [formula, map]);
  // Tên tinh dầu lần trước: ô đang trống hoặc đúng bằng tên tự điền lần trước thì đi theo tinh dầu mới
  // null = chưa đọc lần nào (lúc mở form: giữ nguyên chữ đã lưu)
  const last = useRef<string | undefined | null>(null);
  useEffect(() => {
    if (!formula) return;
    const current = form.getFieldValue("scent")?.trim();
    if (last.current !== null && auto !== last.current && (!current || current === last.current)) form.setFieldValue("scent", auto);
    last.current = auto;
  }, [auto, formula, form]);
  return (
    <Form.Item
      name="scent"
      label="Nốt hương"
      extra={
        <>
          Tự điền theo tinh dầu đã chọn ở phần Công thức, sửa được. Hiện trên thẻ sản phẩm và trang chi tiết.
          {auto && auto !== scent?.trim() && (
            <Button type="link" size="small" style={{ paddingInline: 6, height: "auto" }} onClick={() => form.setFieldValue("scent", auto)}>
              Dùng tên tinh dầu
            </Button>
          )}
        </>
      }
    >
      <Input maxLength={120} placeholder="VD: Hoa nhài, xạ hương trắng" />
    </Form.Item>
  );
}

// Danh mục, concept, kích cỡ, nốt hương (theo tinh dầu), thời gian cháy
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
          <ScentField />
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="dimensions" label="Kích thước" extra="Dài × rộng × cao hoặc đường kính × cao — hiện trên web, bảng giá.">
            <Input maxLength={60} placeholder="VD: 8 × 8 × 9 cm" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="burnTime" label="Thời gian cháy" className="product-burn">
            <InputNumber min={1} precision={0} suffix="giờ" placeholder="Chưa đo" style={{ width: "100%" }} />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="weight" label="Trọng lượng" style={{ marginBottom: 0 }}>
            <InputNumber min={1} max={100000} precision={0} suffix="g" placeholder="VD: 200" style={{ width: "100%" }} />
          </Form.Item>
        </Col>
      </Row>
    </FormSection>
  );
}
