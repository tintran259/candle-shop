import { Col, Form, Input, InputNumber, Radio, Row, Select } from "antd";
import { Link } from "react-router";
import { FormSection } from "@/components/form/form-section";
import { MoneyInput } from "@/components/money-input";
import { ConceptSelect } from "@/components/products/concept-select";
import { PriceCheckLine } from "@/components/products/product-price";
import { useCategories } from "@/hooks/use-categories";
import { aromaLevelLabels, discountPercent, toOptions } from "@/lib/products/labels";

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

// Danh mục, concept, độ thơm, nốt hương, thời gian cháy
export function ProductClassifySection() {
  const { categories } = useCategories();
  return (
    <FormSection title="Phân loại & đặc tính" description="Dùng cho bộ lọc trên web và thông tin trang chi tiết. Cỡ, loại sáp và thời gian cháy (nếu để trống) tự lấy theo hũ và sáp ở trên.">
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
        <Select placeholder="Chọn danh mục" options={categories.map((c) => ({ value: c.id, label: c.hidden ? `${c.name.vi} (đang ẩn trên web)` : c.name.vi }))} />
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
