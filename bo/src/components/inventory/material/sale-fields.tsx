import { Button, Form, Input, Typography } from "antd";
import { FormSection } from "@/components/form/form-section";
import { MoneyInput } from "@/components/money-input";
import { getSettings } from "@/hooks/use-settings";
import { formatMoney } from "@/lib/format";
import { unitLabel, type Unit } from "@/lib/units";
import { suggestSalePrice } from "@/lib/orders/supplies";

// Giá bán 1 đơn vị khi bán kèm đơn (vật dụng kèm đơn bật Tính tiền khách điền sẵn giá này) + Ghi chú.
// Chưa đặt giá bán thì gợi ý giá nhập × hệ số gợi ý giá (Cài đặt › Giá bán)
export function SaleFields({ unit, unitCost }: { unit: Unit; unitCost?: number }) {
  const form = Form.useFormInstance();
  const suggest = suggestSalePrice(unitCost, getSettings().priceMarkup);
  return (
    <>
      <FormSection title="Bán kèm đơn" description="Giá khách trả khi thêm nguyên liệu này làm vật dụng kèm đơn và bật “Tính tiền khách” (vd hũ trứng, hộp quà). Không bắt buộc.">
        <Form.Item
          name="salePrice"
          label={`Giá bán 1 ${unitLabel[unit]}`}
          extra={
            suggest !== undefined && (
              <>
                Gợi ý {formatMoney(suggest)} (giá nhập × {getSettings().priceMarkup}).{" "}
                <Button type="link" size="small" style={{ padding: 0, height: "auto" }} onClick={() => form.setFieldValue("salePrice", suggest)}>
                  Dùng giá gợi ý
                </Button>
              </>
            )
          }
          style={{ marginBottom: 0 }}
        >
          <MoneyInput min={0} placeholder={suggest !== undefined ? formatMoney(suggest) : "Chưa đặt"} aria-label="Giá bán" style={{ width: "100%", maxWidth: 240 }} />
        </Form.Item>
        {unitCost === undefined && (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Chưa có giá nhập nên chưa có giá gợi ý.
          </Typography.Text>
        )}
      </FormSection>

      <FormSection title="Ghi chú">
        <Form.Item name="note" noStyle>
          <Input.TextArea autoSize={{ minRows: 2, maxRows: 5 }} maxLength={300} placeholder="VD: nhà cung cấp, hạn dùng, nơi cất…" />
        </Form.Item>
      </FormSection>
    </>
  );
}
