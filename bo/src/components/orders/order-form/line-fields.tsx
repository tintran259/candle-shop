import { DeleteOutlined, EditOutlined, ExperimentOutlined, InboxOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, Avatar, Button, Flex, Form, InputNumber, Select, Tag, Typography, type FormInstance } from "antd";
import { useMemo } from "react";
import { FormSection } from "@/components/form/form-section";
import { searchFilter, type OrderFormValues } from "@/components/orders/order-form/model";
import { LinePrice } from "@/components/orders/order-form/line-price";
import { WholesaleFields } from "@/components/orders/order-form/wholesale-fields";
import { MaterialSelect } from "@/components/inventory/material-select";
import { itemLabel } from "@/lib/orders/labels";
import { autoPrice, materialLine, type PriceSource } from "@/lib/orders/wholesale";
import { ItemThumb } from "@/components/orders/order-view";
import { maxJars } from "@/lib/orders/materials";
import type { MaterialMap } from "@/lib/inventory/stock";
import { formatMoney, formatNumber } from "@/lib/format";
import { lineTotal, type DraftLine } from "@/lib/orders/create";
import type { Order } from "@/lib/orders/types";
import type { Product } from "@/lib/products/types";
import { fold } from "@/lib/search";
import { brand } from "@/theme";
import { imageUrl } from "@/lib/image";

type Props = {
  form: FormInstance<OrderFormValues>;
  lines: DraftLine[];
  // Đơn đã Bắt đầu làm: chỉ xem sản phẩm
  locked?: Order;
  products: Product[];
  map: MaterialMap;
  // % lời nguyên liệu và % chiết khấu của Bảng giá sỉ lần trước
  markup: number;
  discount: number;
  // Đổi giá bằng nút / đổi loại đơn (form không tự báo đã sửa)
  onDirty: () => void;
  // Mở popup Nến theo yêu cầu cho dòng index, hoặc "new" để thêm
  onCraft: (index: number | "new") => void;
};

// Khối Sản phẩm: nến có sẵn (giá theo trang Sản phẩm), nến theo yêu cầu (công thức chọn từ Kho, giá tự đặt);
// đơn sỉ thêm nguyên liệu bán lại, giá trừ % chiết khấu và sửa được từng dòng
export function LineFields({ form, lines, locked, products, map, markup, discount, onDirty, onCraft }: Props) {
  const percent = Form.useWatch("wholesale", { form, preserve: true }) as number | undefined;
  const wholesale = percent !== undefined;
  const source = useMemo<PriceSource>(() => ({ products, map, markup }), [products, map, markup]);
  const materials = useMemo(() => [...map.values()], [map]);
  const productOptions = products.map((p) => ({
    value: p.id,
    search: `${p.name} ${p.slug}`,
    label: (
      <Flex align="center" gap={8}>
        <Typography.Text ellipsis style={{ flex: 1 }}>
          {p.name}
        </Typography.Text>
        {p.status === "hidden" && <Tag style={{ marginInlineEnd: 0 }}>Đang ẩn</Tag>}
        <Typography.Text type="secondary" className="tabular" style={{ fontSize: 12 }}>
          {formatMoney(autoPrice({ kind: "product", productId: p.id }, percent, source) ?? p.price)}
        </Typography.Text>
      </Flex>
    ),
  }));

  return (
    <FormSection title="Sản phẩm" description="Nến có sẵn lấy giá theo trang Sản phẩm. Nến theo yêu cầu chọn nguyên liệu từ Kho, giá do bạn đặt.">
      {locked ? (
        <LockedItems order={locked} />
      ) : (
        <>
          <WholesaleFields form={form} percent={percent} discount={discount} source={source} onDirty={onDirty} />
          <Form.List name="lines">
            {(fields, { add, remove }) => (
              <Flex vertical gap={8}>
                {!fields.length && (
                  <div className="order-lines-empty">
                    <Typography.Text type="secondary">Chưa có sản phẩm — thêm nến có sẵn hoặc nến theo yêu cầu của khách.</Typography.Text>
                  </div>
                )}
                {fields.map((field) => {
                  const line = (lines[field.name] ?? form.getFieldValue(["lines", field.name])) as DraftLine | undefined;
                  const custom = line?.kind === "custom";
                  const material = line?.kind === "material";
                  const jars = (custom || material) && line.recipe ? maxJars(new Map(line.recipe.map((r) => [r.materialId, r.quantity])), map) : Infinity;
                  const short = (line?.quantity ?? 1) > jars;
                  return (
                    <div key={field.key} className="order-line" role="group" aria-label={`Sản phẩm ${field.name + 1}`}>
                      <span className="order-line-thumb" aria-hidden>
                        {material ? (
                          <InboxOutlined style={{ color: brand.emberDark, fontSize: 18 }} />
                        ) : custom ? (
                          <ExperimentOutlined style={{ color: brand.emberDark, fontSize: 18 }} />
                        ) : line?.image ? (
                          <Avatar shape="square" size={44} src={imageUrl(line.image, 44)} alt="" />
                        ) : (
                          <PlusOutlined style={{ color: "#b0a69b" }} />
                        )}
                      </span>
                      <div className="order-line-main">
                        {custom ? (
                          <>
                            <Flex align="center" gap={8} wrap>
                              <Typography.Text strong>{line.name || "Nến theo yêu cầu"}</Typography.Text>
                              {jars !== Infinity && (
                                // Quá số Kho làm được chỉ cảnh báo: bấm Tạo đơn sẽ hỏi Vẫn nhận đơn như nến có sẵn (use-submit.tsx)
                                <Tag color={short || jars === 0 ? "error" : jars <= 5 ? "warning" : "success"} style={{ marginInlineEnd: 0 }}>
                                  Kho {short ? "chỉ đủ" : "đủ"} {formatNumber(jars)} cây{short && ", cần mua thêm"}
                                </Tag>
                              )}
                            </Flex>
                            <Typography.Paragraph type="secondary" ellipsis={{ rows: 2, tooltip: line.custom }} style={{ margin: "2px 0 0", fontSize: 13 }}>
                              {line.custom}
                            </Typography.Paragraph>
                            <Button type="link" size="small" icon={<EditOutlined />} onClick={() => onCraft(field.name)} style={{ padding: 0, height: "auto", alignSelf: "flex-start" }}>
                              Sửa công thức
                            </Button>
                          </>
                        ) : material ? (
                          <>
                            <Form.Item name={[field.name, "materialId"]} rules={[{ required: true, message: "Chọn nguyên liệu." }]} style={{ marginBottom: 0 }}>
                              <MaterialSelect
                                materials={materials}
                                ariaLabel="Chọn nguyên liệu"
                                placeholder="Tìm nguyên liệu trong Kho…"
                                style={{ width: "100%" }}
                                onChange={(id) => {
                                  const m = map.get(id);
                                  if (m) form.setFieldValue(["lines", field.name], materialLine(line, m, percent, source));
                                }}
                              />
                            </Form.Item>
                            {short && (
                              <Typography.Text type="danger" style={{ fontSize: 12 }}>
                                Kho chỉ đủ {formatNumber(jars)} × {line.unit}, cần mua thêm
                              </Typography.Text>
                            )}
                          </>
                        ) : (
                          <Form.Item name={[field.name, "productId"]} rules={[{ required: true, message: "Chọn sản phẩm." }]} style={{ marginBottom: 0 }}>
                            <Select
                              showSearch
                              placeholder="Tìm nến có sẵn…"
                              aria-label="Chọn sản phẩm"
                              filterOption={searchFilter(fold)}
                              options={productOptions}
                              onChange={(id: string) => {
                                const p = products.find((x) => x.id === id);
                                if (p)
                                  form.setFieldValue(["lines", field.name], {
                                    ...line,
                                    productId: id,
                                    name: p.name,
                                    image: p.images[0],
                                    price: autoPrice({ kind: "product", productId: id }, percent, source),
                                  });
                              }}
                            />
                          </Form.Item>
                        )}
                        <LinePrice form={form} index={field.name} line={line} percent={percent} source={source} />
                      </div>
                      <Form.Item name={[field.name, "quantity"]} className="order-line-qty" rules={[{ required: true, type: "number", min: 1, message: "Tối thiểu 1." }]} style={{ marginBottom: 0 }}>
                        <InputNumber min={1} max={1000} precision={0} aria-label="Số lượng" prefix="×" style={{ width: "100%" }} />
                      </Form.Item>
                      <Typography.Text strong className="tabular order-line-total">
                        {line ? formatMoney(lineTotal(line)) : "—"}
                      </Typography.Text>
                      <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Bỏ sản phẩm ${field.name + 1}`} onClick={() => remove(field.name)} className="order-line-remove" />
                    </div>
                  );
                })}
                <Flex gap={8} wrap className="order-line-add" style={{ marginTop: 4 }}>
                  <Button icon={<PlusOutlined />} onClick={() => add({ kind: "product", quantity: 1 })}>
                    Nến có sẵn
                  </Button>
                  <Button icon={<ExperimentOutlined />} onClick={() => onCraft("new")}>
                    Nến theo yêu cầu
                  </Button>
                  {wholesale && (
                    <Button icon={<InboxOutlined />} onClick={() => add({ kind: "material", quantity: 1 })}>
                      Nguyên liệu
                    </Button>
                  )}
                </Flex>
              </Flex>
            )}
          </Form.List>
        </>
      )}
    </FormSection>
  );
}

// Đơn đã Bắt đầu làm: chỉ xem sản phẩm, không sửa
function LockedItems({ order }: { order: Order }) {
  return (
    <Flex vertical gap={10}>
      <Alert type="info" showIcon title="Đơn đã bắt đầu làm — không đổi sản phẩm được" description="Nguyên liệu đã trừ Kho. Muốn đổi sản phẩm thì hủy đơn rồi tạo đơn mới." />
      {order.items.map((i) => (
        <Flex key={i.id} gap={12} align="center">
          <ItemThumb item={i} size={40} />
          <Flex vertical style={{ flex: 1, minWidth: 0 }}>
            <Typography.Text strong>{itemLabel(i)}</Typography.Text>
            {i.custom && (
              <Typography.Text type="secondary" ellipsis style={{ fontSize: 12 }}>
                {i.custom}
              </Typography.Text>
            )}
          </Flex>
          <Typography.Text className="tabular">
            {formatMoney(i.price)} × {i.quantity}
          </Typography.Text>
        </Flex>
      ))}
    </Flex>
  );
}
