import { CheckOutlined, CloseOutlined, PhoneOutlined, RedoOutlined } from "@ant-design/icons";
import { App, Button, Flex, Tag, Typography } from "antd";
import { MapsButton } from "@/components/delivery/stop-list";
import { useOrders } from "@/hooks/use-orders";
import { useSettings } from "@/hooks/use-settings";
import { telLink } from "@/lib/delivery/links";
import { formatMoney } from "@/lib/format";
import { remaining, statusOf } from "@/lib/orders/labels";
import type { Order } from "@/lib/orders/types";
import { afterSave } from "@/lib/local-store";

// Thông tin + nút của một đơn trong danh sách giao (lộ trình vừa lập và chuyến đang giao — docs/pages/delivery.md#đi-giao):
// trạng thái đơn, Đã trả đủ / Cần thu …, số lần đã giao hỏng, ghi chú của khách; Google Maps, Gọi khách, Đã giao,
// Giao không được / Giao lại (chỉ trong chuyến đang giao, có onFail — giao lại không mất đơn, số lần giao cộng dồn tới tối đa ở Cài đặt).
// Đã giao với đơn còn Chờ giao: ghi Giao cho vận chuyển (Shop tự giao) rồi Hoàn tất; đơn Giao không thành: Giao lại rồi Hoàn tất — như bấm hai bước ở trang đơn
export function StopActions({ order: o, carrier, onFail }: { order: Order; carrier: string; onFail?: (o: Order) => void }) {
  const { message, modal } = App.useApp();
  const { ship, advance, redeliver } = useOrders();
  const { settings } = useSettings();
  const attempts = o.deliveryAttempts ?? 0;
  const due = remaining(o);
  const status = statusOf(o.status, o);
  const open = o.status === "ready" || o.status === "shipping" || o.status === "delivery_failed";

  const deliver = () => {
    if (o.status === "ready") ship(o.id, { carrierId: "self", carrier, at: new Date().toISOString() });
    if (o.status === "delivery_failed") redeliver(o.id);
    advance(o.id);
    afterSave(() => message.success(`Đơn ${o.code}: Hoàn tất${due ? ` · đã thu ${formatMoney(due)}` : ""}`));
  };
  // Hộp xác nhận giữa màn hình (Popconfirm bị lệch / tràn mép trên điện thoại)
  const confirm = () =>
    modal.confirm({
      title: due > 0 ? `Đã thu ${formatMoney(due)}?` : "Khách đã nhận hàng?",
      content: `Đơn ${o.code} chuyển Hoàn tất (khách đã nhận)${due > 0 ? ", ghi nhận đã thu đủ" : ""}.`,
      okText: "Đã giao",
      cancelText: "Chưa",
      centered: true,
      onOk: deliver,
    });
  const again = () => {
    redeliver(o.id);
    afterSave(() => message.info(`Đơn ${o.code}: giao lại lần ${attempts + 1} — Đang giao.`));
  };

  // Đã giao chỉ là nút chính khi đang đi giao (onFail); ở lộ trình vừa lập nút chính là Bắt đầu giao
  const tap = { block: true } as const;
  const buttons = [
    <MapsButton key="maps" address={o.shippingAddress} {...tap} />,
    o.customer.phone && (
      <Button key="call" icon={<PhoneOutlined />} href={telLink(o.customer.phone)} {...tap}>
        Gọi khách
      </Button>
    ),
    open && (
      <Button key="done" type={onFail ? "primary" : "default"} icon={<CheckOutlined />} onClick={confirm} {...tap}>
        Đã giao
      </Button>
    ),
    o.status === "delivery_failed" && onFail && (
      <Button key="again" icon={<RedoOutlined />} onClick={again} {...tap}>
        Giao lại
      </Button>
    ),
    o.status === "shipping" && onFail && (
      <Button key="fail" danger icon={<CloseOutlined />} onClick={() => onFail(o)} {...tap}>
        Giao không được
      </Button>
    ),
  ].filter(Boolean);

  return (
    <Flex vertical gap={8} style={{ marginTop: 6 }}>
      <Flex gap={8} wrap align="center">
        <Tag color={status.color}>{status.label}</Tag>
        {o.status !== "cancelled" && (due > 0 ? <Tag color="gold">Cần thu {formatMoney(due)}</Tag> : <Tag color="green">Đã trả đủ</Tag>)}
        {attempts > 0 && open && (
          <Tag color="volcano">
            Đã giao hỏng {attempts}/{settings.maxDeliveryAttempts}
          </Tag>
        )}
      </Flex>
      {o.status === "delivery_failed" && o.deliveryIssue && (
        <Typography.Text type="danger" style={{ fontSize: 13 }}>
          Lý do: {o.deliveryIssue}
        </Typography.Text>
      )}
      {o.note && (
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          Ghi chú: {o.note}
        </Typography.Text>
      )}
      {/* Lưới 2 cột, nút cao 44px — dễ bấm bằng ngón cái; số nút lẻ thì nút cuối chiếm cả hàng */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, maxWidth: 440 }}>
        {buttons.map((b, i) => (
          <div key={i} style={{ gridColumn: i === buttons.length - 1 && buttons.length % 2 ? "1 / -1" : undefined }}>
            {b}
          </div>
        ))}
      </div>
    </Flex>
  );
}
