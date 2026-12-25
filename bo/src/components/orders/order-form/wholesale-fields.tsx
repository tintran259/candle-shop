import { Flex, Form, InputNumber, Segmented, Typography, type FormInstance } from "antd";
import type { OrderFormValues } from "@/components/orders/order-form/model";
import { repriceLines, type PriceSource } from "@/lib/orders/wholesale";

type Props = {
  form: FormInstance<OrderFormValues>;
  // % đang tính vào giá, undefined = bán lẻ
  percent?: number;
  // % điền sẵn khi chuyển sang bán sỉ (Bảng giá sỉ lần trước)
  discount: number;
  source: PriceSource;
  onDirty: () => void;
};

// Bán lẻ / Bán sỉ và % chiết khấu cả đơn (docs/pages/orders.md#đơn-sỉ). Đổi thì tính lại giá các dòng chưa sửa tay
export function WholesaleFields({ form, percent, discount, source, onDirty }: Props) {
  const apply = (next: number | undefined) => {
    const from = form.getFieldValue("wholesale") as number | undefined;
    form.setFieldsValue({ wholesale: next, lines: repriceLines(form.getFieldValue("lines") ?? [], from, next, source) });
    onDirty();
  };
  const wholesale = percent !== undefined;
  return (
    <Flex vertical gap={8} style={{ marginBottom: 12 }}>
      <Flex align="center" gap={12} wrap>
        <Segmented<"retail" | "wholesale">
          aria-label="Loại đơn"
          value={wholesale ? "wholesale" : "retail"}
          options={[
            { value: "retail", label: "Bán lẻ" },
            { value: "wholesale", label: "Bán sỉ" },
          ]}
          onChange={(k) => {
            if (k === "wholesale") form.setFieldsValue({ wholesaleInput: discount, discountCode: undefined });
            apply(k === "wholesale" ? discount : undefined);
          }}
        />
        {wholesale && (
          <Flex align="center" gap={8}>
            <Typography.Text>Chiết khấu</Typography.Text>
            <Form.Item name="wholesaleInput" rules={[{ required: true, message: "Nhập % chiết khấu." }]} style={{ marginBottom: 0 }}>
              <InputNumber<number>
                min={0}
                max={90}
                precision={0}
                suffix="%"
                inputMode="numeric"
                aria-label="Chiết khấu sỉ"
                style={{ width: 100 }}
                onChange={(n) => typeof n === "number" && n >= 0 && n <= 90 && apply(Math.round(n))}
              />
            </Form.Item>
          </Flex>
        )}
      </Flex>
      {wholesale && (
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          Giá sỉ = giá lẻ − {percent}%, như Bảng giá sỉ. Sửa được giá từng dòng; dòng đã sửa tay không đổi theo %. Đơn sỉ không dùng mã giảm giá.
        </Typography.Text>
      )}
    </Flex>
  );
}
