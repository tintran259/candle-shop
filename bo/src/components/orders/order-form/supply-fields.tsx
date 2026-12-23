import { GiftOutlined } from "@ant-design/icons";
import { Button, Flex, Form, Typography } from "antd";
import { Link } from "react-router";
import { FormSection } from "@/components/form/form-section";
import { SupplyRows } from "@/components/orders/supply-rows";
import { formatMoney, formatNumber } from "@/lib/format";
import type { MaterialMap } from "@/lib/inventory/stock";
import { giftCost, supplyCharge, toSupplies, withDefaults, type SupplyDefault, type SupplyDraft } from "@/lib/orders/supplies";
import type { Order } from "@/lib/orders/types";
import { unitLabel } from "@/lib/units";

type Props = { locked?: Order; defaults: SupplyDefault[]; map: MaterialMap; onAdd: () => void };

const DESCRIPTION = "Hộp, thiệp… đi kèm cả đơn. Bật “Tính tiền khách” để cộng vào tổng đơn; tắt là tặng — shop chịu giá nhập. Luôn giữ và trừ Kho, giá nhập vào giá vốn đơn.";

// Vật dụng kèm đơn (hộp đóng gói, thiệp…) ở Tạo / Sửa đơn. Nút Thêm vật dụng mặc định lấy danh sách ở Cài đặt › Vật dụng kèm đơn
// (link Sửa danh sách mở tab mới để không mất đơn đang nhập). Cuối khối: tổng tính khách / shop chịu
export function SupplyFields({ locked, defaults, map, onAdd }: Props) {
  const form = Form.useFormInstance();
  const drafts = Form.useWatch("supplies", { form, preserve: true }) as SupplyDraft[] | undefined;
  if (locked)
    return (
      <FormSection title="Vật dụng kèm đơn" description="Đơn đã bắt đầu làm — vật dụng đã trừ Kho, không đổi được nữa.">
        {locked.supplies?.length ? (
          <Flex vertical gap={4}>
            {locked.supplies.map((s) => {
              const unit = map.get(s.materialId)?.unit;
              return (
                <Typography.Text key={s.materialId}>
                  {s.name} · {formatNumber(s.quantity)} {unit ? unitLabel[unit] : ""} · {s.price !== undefined ? formatMoney(Math.round(s.price * s.quantity)) : "tặng"}
                </Typography.Text>
              );
            })}
          </Flex>
        ) : (
          <Typography.Text type="secondary">Không có.</Typography.Text>
        )}
      </FormSection>
    );

  const supplies = toSupplies(drafts, map);
  const charged = supplyCharge(supplies);
  const gift = giftCost(supplies, map);
  return (
    <FormSection title="Vật dụng kèm đơn" description={DESCRIPTION}>
      <SupplyRows
        name="supplies"
        empty={defaults.length ? "Chưa có vật dụng — bấm “Thêm vật dụng mặc định” để thêm danh sách đã cài." : "Chưa có vật dụng nào."}
        actions={
          <Button
            icon={<GiftOutlined />}
            disabled={!defaults.length}
            title={defaults.length ? undefined : "Chưa có danh sách mặc định — thêm ở Cài đặt › Vật dụng kèm đơn."}
            onClick={() => {
              form.setFieldValue("supplies", withDefaults(form.getFieldValue("supplies"), defaults));
              onAdd();
            }}
            block
          >
            Thêm vật dụng mặc định
          </Button>
        }
      />
      <Flex justify="space-between" align="center" gap={8} wrap style={{ marginTop: 12 }}>
        {supplies.length > 0 ? (
          <Typography.Text style={{ fontSize: 13 }}>
            Tính khách <b className="tabular">{formatMoney(charged)}</b> · Shop chịu <b className="tabular">{formatMoney(gift)}</b>
          </Typography.Text>
        ) : (
          <span />
        )}
        <Link to="/settings#vat-dung-kem-don" target="_blank" className="more-link" style={{ fontSize: 13 }}>
          Sửa danh sách mặc định
        </Link>
      </Flex>
    </FormSection>
  );
}
