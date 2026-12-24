import { CarOutlined, DeleteOutlined } from "@ant-design/icons";
import { App, Button, Collapse, Empty, Flex, Popconfirm, Tag, Typography } from "antd";
import { useMemo } from "react";
import { StopList } from "@/components/delivery/stop-list";
import { startTrip, useDeliveryTrips } from "@/hooks/use-delivery";
import { useOrders } from "@/hooks/use-orders";
import { formatDistance, formatDuration } from "@/lib/delivery/distance";
import { tripStatusLabels, type Trip } from "@/lib/delivery/types";
import { afterSave } from "@/lib/local-store";

const when = (iso: string) => new Date(iso).toLocaleString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

// Chuyến đã lưu (chưa đi) + chuyến đã xong gần đây. Chuyến đã lưu: Bắt đầu giao (đơn còn Chờ giao → Đang giao) hoặc xóa
export function TripList({ carrier }: { carrier: string }) {
  const { message } = App.useApp();
  const { trips, remove } = useDeliveryTrips();
  const { orders, ship, redeliver } = useOrders();
  const byId = useMemo(() => new Map(orders.map((o) => [o.id, o])), [orders]);
  const shown = trips.filter((t) => t.status !== "active");

  if (!shown.length) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có chuyến nào được lưu." />;

  const go = (t: Trip) => {
    const n = startTrip(t, orders, { ship, redeliver }, carrier);
    afterSave(() => message.success(n ? `Bắt đầu giao ${n} đơn.` : "Các đơn trong chuyến không còn Chờ giao / cần giao lại — chuyến vẫn chuyển sang Đang giao."));
  };

  return (
    <Collapse
      items={shown.map((t) => ({
        key: t.id,
        label: (
          <Flex gap={8} wrap align="center">
            <Tag color={tripStatusLabels[t.status].color}>{tripStatusLabels[t.status].label}</Tag>
            <Typography.Text strong>{when(t.createdAt)}</Typography.Text>
            <Typography.Text type="secondary">
              {t.stops.length} đơn · {formatDistance(t.distance)} · {formatDuration(t.duration)}
              {t.roundTrip ? " · quay về" : ""}
            </Typography.Text>
          </Flex>
        ),
        extra:
          t.status === "planned" ? (
            <Flex gap={8} onClick={(e) => e.stopPropagation()}>
              <Button size="small" type="primary" icon={<CarOutlined />} onClick={() => go(t)}>
                Bắt đầu giao
              </Button>
              <Popconfirm
                title="Xóa chuyến này?"
                description="Đơn không đổi, chỉ bỏ kế hoạch giao."
                okText="Xóa"
                okButtonProps={{ danger: true }}
                cancelText="Quay lại"
                onConfirm={() => void remove(t.id)}
              >
                <Button size="small" danger icon={<DeleteOutlined />} aria-label="Xóa chuyến" />
              </Popconfirm>
            </Flex>
          ) : undefined,
        children: <StopList stops={t.stops} orders={byId} startLabel={t.start.label ?? "Điểm xuất phát"} back={t.roundTrip ? {} : undefined} />,
      }))}
    />
  );
}
