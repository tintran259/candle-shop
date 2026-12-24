import { AimOutlined, CheckCircleFilled, EnvironmentOutlined, ExclamationCircleOutlined, LoadingOutlined } from "@ant-design/icons";
import { Button, Checkbox, Empty, Flex, Select, Tag, Typography } from "antd";
import { Link } from "react-router";
import { ManualGeo } from "@/components/delivery/manual-geo";
import { ItemStack } from "@/components/orders/order-view";
import { formatDate, formatMoney } from "@/lib/format";
import { geoFresh } from "@/lib/delivery/types";
import { remaining } from "@/lib/orders/labels";
import { itemsText } from "@/lib/orders/shipping";
import type { Order } from "@/lib/orders/types";

// Đơn Shop tự giao (Chờ giao / Đang giao ngoài chuyến / Giao không thành còn lượt — nhãn "Giao lại") để chọn vào chuyến: lọc theo ngày làm xong, mỗi đơn có tình trạng vị trí (đã có / chỉnh tay / chưa có / địa chỉ đã sửa)
type Props = {
  orders: Order[];
  day: string | undefined;
  onDay: (day: string | undefined) => void;
  selected: Set<string>;
  onSelect: (ids: Set<string>) => void;
  // Đơn đang nằm trong chuyến đã lưu (chưa đi) → tên chuyến
  planned: Map<string, string>;
  locating: Set<string>;
  // Không tìm thấy trên bản đồ
  missing: Set<string>;
  // Không gọi được dịch vụ bản đồ (mạng / máy chủ)
  failed: Set<string>;
  // Số lần giao tối đa (Cài đặt) — đơn giao lại hiện "đã giao hỏng n/max"
  maxAttempts: number;
  onLocate: (o: Order) => void;
};

function GeoState({ o, locating, missing, failed, onLocate }: { o: Order } & Pick<Props, "locating" | "missing" | "failed" | "onLocate">) {
  if (geoFresh(o.shippingGeo, o.shippingAddress) && o.shippingGeo.approx && o.shippingGeo.source === "auto")
    return (
      <Flex gap={8} align="center" wrap>
        <Typography.Text type="warning" style={{ fontSize: 13 }}>
          <ExclamationCircleOutlined /> Vị trí gần đúng (chưa đúng số nhà) — thứ tự giao có thể lệch một chút
        </Typography.Text>
        <ManualGeo order={o} />
      </Flex>
    );
  if (geoFresh(o.shippingGeo, o.shippingAddress))
    return (
      <Typography.Text type="success" style={{ fontSize: 13 }}>
        <CheckCircleFilled /> {o.shippingGeo.source === "manual" ? "Vị trí đã chỉnh tay" : "Đã có vị trí"}
      </Typography.Text>
    );
  if (locating.has(o.id))
    return (
      <Typography.Text type="secondary" style={{ fontSize: 13 }}>
        <LoadingOutlined /> Đang tìm vị trí…
      </Typography.Text>
    );
  return (
    <Flex gap={8} align="center" wrap>
      <Typography.Text type={missing.has(o.id) || failed.has(o.id) ? "danger" : "warning"} style={{ fontSize: 13 }}>
        <ExclamationCircleOutlined />{" "}
        {failed.has(o.id)
          ? "Không gọi được bản đồ — thử lại hoặc nhập vị trí"
          : missing.has(o.id)
            ? "Không tìm thấy trên bản đồ — sửa địa chỉ đơn hoặc nhập vị trí"
            : o.shippingGeo
              ? "Địa chỉ đã sửa, cần tìm lại vị trí"
              : "Chưa có vị trí"}
      </Typography.Text>
      <Button size="small" icon={<AimOutlined />} loading={locating.has(o.id)} onClick={() => onLocate(o)}>
        Tìm vị trí
      </Button>
      <ManualGeo order={o} />
    </Flex>
  );
}

export function OrderPicker({ orders, day, onDay, selected, onSelect, planned, locating, missing, failed, maxAttempts, onLocate }: Props) {
  const days = [...new Set(orders.map((o) => o.readyDate))].sort();
  const shown = day ? orders.filter((o) => o.readyDate === day) : orders;
  const picked = shown.filter((o) => selected.has(o.id)).length;
  const toggle = (id: string, on: boolean) => {
    const next = new Set(selected);
    if (on) next.add(id);
    else next.delete(id);
    onSelect(next);
  };

  return (
    <Flex vertical gap={12}>
      <Flex justify="space-between" align="center" wrap gap={8}>
        <Checkbox
          checked={!!shown.length && picked === shown.length}
          indeterminate={picked > 0 && picked < shown.length}
          disabled={!shown.length}
          onChange={(e) => onSelect(new Set(e.target.checked ? shown.map((o) => o.id) : []))}
        >
          Chọn tất cả ({picked}/{shown.length})
        </Checkbox>
        <Select
          aria-label="Lọc theo ngày làm xong"
          value={day ?? ""}
          onChange={(v) => onDay(v || undefined)}
          style={{ minWidth: 170 }}
          options={[{ value: "", label: "Mọi ngày làm xong" }, ...days.map((d) => ({ value: d, label: `Làm xong ${formatDate(d)}` }))]}
        />
      </Flex>
      {!shown.length && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có đơn Shop tự giao đang Chờ giao, Đang giao ngoài chuyến hoặc cần giao lại." />}
      {shown.map((o) => (
        <Flex
          key={o.id}
          gap={12}
          align="flex-start"
          // Bấm cả thẻ để chọn / bỏ chọn (dễ trúng trên điện thoại); bấm link mã đơn / nút Tìm vị trí thì không
          onClick={(e) => !(e.target as HTMLElement).closest("a, button, input") && toggle(o.id, !selected.has(o.id))}
          style={{
            cursor: "pointer",
            padding: 12,
            border: "1px solid var(--ant-color-border-secondary, #f0f0f0)",
            borderRadius: 8,
            background: selected.has(o.id) ? "var(--ant-color-primary-bg, #fff7e6)" : undefined,
          }}
        >
          <Checkbox checked={selected.has(o.id)} onChange={(e) => toggle(o.id, e.target.checked)} aria-label={`Chọn đơn ${o.code}`} style={{ marginTop: 2 }} />
          <Flex vertical gap={4} style={{ minWidth: 0, flex: 1 }}>
            <Flex gap={8} wrap align="center">
              <Link to={`?order=${o.id}`} className="tabular" style={{ fontWeight: 600 }}>
                {o.code}
              </Link>
              <Typography.Text>{o.customer.name}</Typography.Text>
              <Typography.Text type="secondary" className="tabular">
                {o.customer.phone}
              </Typography.Text>
              {remaining(o) > 0 && <Tag color="gold">Thu {formatMoney(remaining(o))}</Tag>}
              {planned.has(o.id) && <Tag color="blue">Trong chuyến {planned.get(o.id)}</Tag>}
              {o.status === "shipping" && <Tag color="purple">Đang giao · chưa có chuyến</Tag>}
              {o.status === "delivery_failed" && (
                <Tag color="red">
                  Giao lại · đã hỏng {o.deliveryAttempts ?? 1}/{maxAttempts}
                </Tag>
              )}
            </Flex>
            {o.status === "delivery_failed" && o.deliveryIssue && (
              <Typography.Text type="danger" style={{ fontSize: 13 }}>
                Lần trước: {o.deliveryIssue}
              </Typography.Text>
            )}
            <Flex gap={8} align="center">
              <ItemStack order={o} size={32} />
              <Typography.Text style={{ fontSize: 13, minWidth: 0 }}>{itemsText(o)}</Typography.Text>
            </Flex>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              <EnvironmentOutlined /> {o.shippingAddress || "Chưa có địa chỉ"} · làm xong {formatDate(o.readyDate)}
            </Typography.Text>
            {o.shippingAddress && <GeoState o={o} locating={locating} missing={missing} failed={failed} onLocate={onLocate} />}
          </Flex>
        </Flex>
      ))}
    </Flex>
  );
}
