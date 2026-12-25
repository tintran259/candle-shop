import { Button, Flex, Form, Typography, type FormInstance } from "antd";
import { MoneyInput } from "@/components/money-input";
import type { OrderFormValues } from "@/components/orders/order-form/model";
import { formatMoney } from "@/lib/format";
import type { DraftLine } from "@/lib/orders/create";
import { autoPrice, lineCost, type PriceSource } from "@/lib/orders/wholesale";

type Props = { form: FormInstance<OrderFormValues>; index: number; line?: DraftLine; percent?: number; source: PriceSource };

// Đơn giá của một dòng. Đơn lẻ: chỉ xem (theo trang Sản phẩm). Đơn sỉ và nguyên liệu bán lại: ô sửa giá, nút về giá tự tính, cảnh báo dưới giá vốn
export function LinePrice({ form, index, line, percent, source }: Props) {
  const wholesale = percent !== undefined;
  const editable = line && ((line.kind === "product" && wholesale && line.productId) || (line.kind === "material" && line.materialId));
  const cost = line && (wholesale || line.kind === "material") ? lineCost(line, source) : undefined;
  const loss = cost !== undefined && line?.price !== undefined && line.price < cost && (
    <Typography.Text type="danger" className="tabular" style={{ fontSize: 12 }}>
      Dưới giá vốn {formatMoney(Math.round(cost))}
    </Typography.Text>
  );
  if (!editable)
    return (
      <>
        <Typography.Text type="secondary" className="tabular" style={{ fontSize: 12 }}>
          {line?.price !== undefined
            ? `Đơn giá ${formatMoney(line.price)}${wholesale && line.kind === "custom" ? " · giá bạn đặt, không trừ %" : ""}`
            : line?.kind === "material"
              ? "Chọn nguyên liệu để có giá"
              : "Chọn sản phẩm để có giá"}
        </Typography.Text>
        {loss}
      </>
    );

  const auto = autoPrice(line, percent, source);
  const retail = autoPrice(line, undefined, source);
  const list = line.kind === "product" ? source.products.find((p) => p.id === line.productId)?.price : retail;
  const kind = wholesale ? "giá sỉ" : "giá gợi ý";
  return (
    <>
      <Flex align="center" gap={8} wrap style={{ marginTop: 4 }}>
        <Form.Item name={[index, "price"]} rules={[{ required: true, type: "number", min: 0, message: "Nhập giá." }]} style={{ marginBottom: 0 }}>
          <MoneyInput min={0} aria-label={`Đơn giá dòng ${index + 1}`} suffix={line.unit ? `₫ / ${line.unit}` : "₫"} style={{ width: line.unit ? 180 : 140 }} />
        </Form.Item>
        {auto === undefined ? (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {line.kind === "material" ? "Kho chưa có giá nhập — tự nhập giá bán" : "Giá bạn đặt"}
          </Typography.Text>
        ) : line.price === auto ? (
          <Typography.Text type="secondary" className="tabular" style={{ fontSize: 12 }}>
            {wholesale && list !== undefined ? `Giá lẻ ${formatMoney(list)}` : "Giá nhập + % lời ở Bảng giá sỉ"}
          </Typography.Text>
        ) : (
          <Button type="link" size="small" className="tabular" style={{ padding: 0, height: "auto", fontSize: 12 }} onClick={() => form.setFieldValue(["lines", index, "price"], auto)}>
            Về {kind} {formatMoney(auto)}
          </Button>
        )}
      </Flex>
      {loss}
    </>
  );
}
