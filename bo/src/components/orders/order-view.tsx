import { ExperimentOutlined, InboxOutlined } from "@ant-design/icons";
import { Avatar, Flex, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { deadline, paymentState, paymentStateMeta, statusOf } from "@/lib/orders/labels";
import type { Order, OrderItem, OrderStatus } from "@/lib/orders/types";
import { brand } from "@/theme";
import { imageUrl } from "@/lib/image";

// order: để đơn trả sau ghi "Chờ xác nhận / Đã xác nhận"
export function StatusTag({ status, order }: { status: OrderStatus; order?: Pick<Order, "paymentPlan"> }) {
  const meta = statusOf(status, order);
  return (
    <Tag color={meta.color} style={{ marginInlineEnd: 0 }}>
      {meta.label}
    </Tag>
  );
}

// Nhãn đơn sỉ kèm % chiết khấu
export const WholesaleTag = ({ order }: { order: Pick<Order, "wholesale"> }) =>
  order.wholesale === undefined ? null : (
    <Tag color="cyan" style={{ marginInlineEnd: 0 }}>
      Đơn sỉ{order.wholesale ? ` −${order.wholesale}%` : ""}
    </Tag>
  );

export function PaymentTag({ order }: { order: Order }) {
  const s = paymentState(order);
  return (
    <Tag color={paymentStateMeta[s].color} style={{ marginInlineEnd: 0 }}>
      {paymentStateMeta[s].label}
    </Tag>
  );
}

// Ngày làm xong + nhắc hạn (Hôm nay / Ngày mai / Trễ n ngày)
export function ReadyDate({ order }: { order: Order }) {
  const d = deadline(order);
  return (
    <Flex vertical>
      <Typography.Text className="tabular">{dayjs(order.readyDate).format("DD/MM")}</Typography.Text>
      {d && (
        <Typography.Text type={d.tone} strong={d.tone !== "secondary"} style={{ fontSize: 12, whiteSpace: "nowrap" }}>
          {d.label}
        </Typography.Text>
      )}
    </Flex>
  );
}

// Ảnh sản phẩm; nến theo yêu cầu, nguyên liệu không có ảnh thì hiện icon
export function ItemThumb({ item, size = 40 }: { item: OrderItem; size?: number }) {
  return (
    <Avatar
      shape="square"
      size={size}
      src={imageUrl(item.image, 48)}
      icon={item.image ? undefined : item.unit ? <InboxOutlined /> : <ExperimentOutlined />}
      alt=""
      style={{ borderRadius: 10, flexShrink: 0, background: brand.emberLight, color: brand.emberDark }}
    />
  );
}

export function ItemStack({ order, size = 36 }: { order: Order; size?: number }) {
  const shown = order.items.slice(0, 3);
  return (
    <Avatar.Group max={{ count: 3 }} size={size}>
      {shown.map((i) => (
        <ItemThumb key={i.id} item={i} size={size} />
      ))}
    </Avatar.Group>
  );
}
