import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Flex, Form, InputNumber, Switch, Typography } from "antd";
import type { ReactNode } from "react";
import { MaterialSelect } from "@/components/inventory/material-select";
import { MoneyInput } from "@/components/money-input";
import { useInventory } from "@/hooks/use-inventory";
import { formatMoney } from "@/lib/format";
import type { Material } from "@/lib/inventory/types";
import { suggestSalePrice, type SupplyDraft } from "@/lib/orders/supplies";
import { getSettings } from "@/hooks/use-settings";
import { qtyMin, qtyPrecision, unitLabel } from "@/lib/units";

type RowProps = { list: string; name: number; materials: Material[]; onRemove: () => void };

// Một vật dụng = một thẻ: chọn vật dụng (cả hàng) + Xóa; Số lượng + công tắc Tính tiền khách; giá / đơn vị hoặc "Tặng · shop chịu"
function SupplyCard({ list, name, materials, onRemove }: RowProps) {
  const form = Form.useFormInstance();
  const row = (Form.useWatch([list, name], { form, preserve: true }) ?? {}) as SupplyDraft;
  const m = materials.find((x) => x.id === row.materialId);
  const unit = m ? unitLabel[m.unit] : "";
  const qty = row.quantity ?? 0;
  const cost = m?.unitCost !== undefined ? Math.round(m.unitCost * qty) : undefined;
  // Bật Tính tiền khách lần đầu: điền Giá bán của nguyên liệu (Kho); chưa đặt thì gợi ý giá nhập × hệ số gợi ý giá. Sửa được
  const toggle = (on: boolean) => {
    form.setFieldValue([list, name, "charge"], on);
    if (on && row.price === undefined) form.setFieldValue([list, name, "price"], m?.salePrice ?? suggestSalePrice(m?.unitCost, getSettings().priceMarkup) ?? 0);
  };
  return (
    <div className="supply-card" role="group" aria-label={`Vật dụng ${name + 1}`}>
      <Form.Item
        name={[name, "materialId"]}
        rules={[
          { required: true, message: "Chọn vật dụng." },
          ({ getFieldValue }) => ({
            validator: (_, v?: string) =>
              ((getFieldValue(list) ?? []) as SupplyDraft[]).filter((r) => r?.materialId === v).length > 1 ? Promise.reject(new Error("Vật dụng này đã có trong danh sách.")) : Promise.resolve(),
          }),
        ]}
        className="supply-material"
      >
        <MaterialSelect materials={materials} ariaLabel={`Vật dụng dòng ${name + 1}`} placeholder="Chọn vật dụng trong Kho" style={{ width: "100%" }} />
      </Form.Item>
      <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Xóa vật dụng dòng ${name + 1}`} onClick={onRemove} className="supply-remove" />
      <Form.Item name={[name, "quantity"]} label="Số lượng" rules={[{ required: true, type: "number", min: qtyMin(m?.unit), message: "Nhập số lượng." }]} className="supply-qty">
        <InputNumber min={qtyMin(m?.unit)} precision={qtyPrecision(m?.unit)} suffix={unit} inputMode="decimal" aria-label={`Số lượng dòng ${name + 1}`} style={{ width: "100%" }} />
      </Form.Item>
      <label className="supply-charge">
        <Switch checked={!!row.charge} onChange={toggle} aria-label={`Tính tiền khách dòng ${name + 1}`} />
        <span>Tính tiền khách</span>
      </label>
      {row.charge ? (
        <Flex className="supply-price" gap={12} align="flex-end" wrap>
          <Form.Item
            name={[name, "price"]}
            label={`Giá 1 ${unit || "đơn vị"}`}
            rules={[{ required: true, type: "number", min: 0, message: "Nhập giá." }]}
            style={{ flex: "1 1 160px", marginBottom: 0 }}
          >
            <MoneyInput min={0} aria-label={`Giá vật dụng dòng ${name + 1}`} style={{ width: "100%" }} />
          </Form.Item>
          <Typography.Text strong className="tabular" style={{ paddingBottom: 6 }}>
            + {formatMoney(Math.round((row.price ?? 0) * qty))}
          </Typography.Text>
        </Flex>
      ) : (
        <Typography.Text type="secondary" className="supply-price" style={{ fontSize: 13 }}>
          Tặng khách · shop chịu {cost !== undefined ? formatMoney(cost) : "giá nhập (chưa có giá)"}
        </Typography.Text>
      )}
    </div>
  );
}

// Danh sách vật dụng kèm đơn (Tạo / Sửa đơn: "supplies", Cài đặt: "orderSupplies"). Chỉ nguyên liệu theo dõi tồn (giữ / trừ Kho được).
// actions: nút đặt cạnh Thêm vật dụng (vd Thêm vật dụng mặc định)
export function SupplyRows({ name, actions, empty }: { name: string; actions?: ReactNode; empty: string }) {
  const materials = useInventory().materials.filter((m) => m.tracked);
  return (
    <Form.List name={name}>
      {(fields, { add, remove }) => (
        <Flex vertical gap={12}>
          {fields.length ? fields.map((f) => <SupplyCard key={f.key} list={name} name={f.name} materials={materials} onRemove={() => remove(f.name)} />) : <div className="supply-empty">{empty}</div>}
          <div className="supply-actions">
            <Button icon={<PlusOutlined />} onClick={() => add({ quantity: 1 })} block>
              Thêm vật dụng
            </Button>
            {actions}
          </div>
        </Flex>
      )}
    </Form.List>
  );
}
