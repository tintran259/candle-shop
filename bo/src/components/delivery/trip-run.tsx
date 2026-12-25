import { FlagOutlined } from "@ant-design/icons";
import { Alert, App, Button, Card, Flex, Grid, Progress, Typography } from "antd";
import { useEffect, useMemo, useRef, useState } from "react";
import { StopActions } from "@/components/delivery/stop-actions";
import { StopList } from "@/components/delivery/stop-list";
import { DeliveryFailModal } from "@/components/orders/order-delivery";
import { unship, useDeliveryTrips } from "@/hooks/use-delivery";
import { useOrders } from "@/hooks/use-orders";
import { useSettings } from "@/hooks/use-settings";
import { formatDistance, formatDuration } from "@/lib/delivery/distance";
import type { Trip } from "@/lib/delivery/types";
import type { Order } from "@/lib/orders/types";
import { afterSave } from "@/lib/local-store";

// Chuyến đang giao (docs/pages/delivery.md#đi-giao): từng đơn theo thứ tự kèm trạng thái, Đã trả đủ / Cần thu, nút Google Maps, Gọi khách, Đã giao, Giao không được (stop-actions.tsx).
// Giao không được → Giao không thành (còn lượt: nút Giao lại ngay trong chuyến, và đơn trở lại danh sách Lập chuyến mới cho chuyến sau; hết lượt: Đang hoàn về).
// Xử lý hết các đơn thì chuyến tự kết thúc (còn đơn giao không thành có thể giao lại thì chờ bấm); kết thúc khi còn đơn Đang giao → các đơn đó trả về Chờ giao (unship), trở lại danh sách Lập chuyến
export function TripRun({ trip, carrier }: { trip: Trip; carrier: string }) {
  const { message, modal } = App.useApp();
  const mobile = Grid.useBreakpoint().md === false;
  const { orders, failDelivery } = useOrders();
  const { settings } = useSettings();
  const { save } = useDeliveryTrips();
  const [failing, setFailing] = useState<Order>();
  const byId = useMemo(() => new Map(orders.map((o) => [o.id, o])), [orders]);

  const shipping = trip.stops.filter((s) => byId.get(s.orderId)?.status === "shipping");
  const left = shipping.length;
  const done = trip.stops.length - left;
  // Giao không thành còn lượt — vẫn chờ giao lại
  const retry = trip.stops.filter((s) => byId.get(s.orderId)?.status === "delivery_failed").length;

  const finish = () => {
    shipping.forEach((s) => void unship(s.orderId));
    void save({ ...trip, status: "done" });
    const later = left + retry;
    afterSave(() => message.success(`Đã kết thúc chuyến giao.${later ? ` ${later} đơn chưa giao xong nằm ở Lập chuyến mới để giao lần sau.` : ""}`));
  };
  // Đơn nào cũng Hoàn tất / hoàn về / hủy: tự kết thúc sau khi máy chủ nhận bước cuối. closing: chỉ gửi một lần
  const over = trip.stops.every((s) => ["completed", "returning", "returned", "cancelled"].includes(byId.get(s.orderId)?.status ?? ""));
  const closing = useRef(false);
  useEffect(() => {
    if (!over) return void (closing.current = false);
    if (closing.current) return;
    closing.current = true;
    afterSave(() => {
      void save({ ...trip, status: "done" });
      afterSave(() => message.success("Đã xử lý hết các đơn — chuyến giao tự kết thúc."));
    });
  }, [over, trip, save, message]);
  const askFinish = () =>
    left
      ? modal.confirm({
          title: `Còn ${left} đơn chưa giao — vẫn kết thúc chuyến?`,
          content: "Các đơn này trả về Chờ giao (không tính lượt giao hỏng) và trở lại danh sách Lập chuyến mới để giao lần sau.",
          okText: "Kết thúc",
          cancelText: "Quay lại",
          centered: true,
          onOk: finish,
        })
      : finish();

  const finishButton = (
    <Button type={left ? "default" : "primary"} icon={<FlagOutlined />} onClick={askFinish} block={mobile}>
      Kết thúc chuyến
    </Button>
  );

  return (
    // Điện thoại: nút Kết thúc chuyến cuối danh sách, cả hàng (đầu thẻ nhỏ không đủ chỗ)
    <Card size={mobile ? "small" : "default"} title="Đang giao" id={`trip-${trip.id}`} style={{ scrollMarginTop: 72 }} extra={!mobile && finishButton}>
      <Flex vertical gap={16}>
        <Typography.Text type="secondary" style={{ fontWeight: 400, fontSize: 13 }}>
          {trip.stops.length} đơn · {formatDistance(trip.distance)} · {formatDuration(trip.duration)}
          {trip.roundTrip ? " · quay về" : ""}
        </Typography.Text>
        <Progress percent={Math.round((done / Math.max(1, trip.stops.length)) * 100)} format={() => `${done}/${trip.stops.length} đơn`} aria-label="Tiến độ giao" />
        {!left && retry > 0 && (
          <Alert
            type="info"
            showIcon
            title="Chỉ còn đơn giao không thành."
            description={`${retry} đơn giao không thành: bấm Giao lại nếu giao tiếp trong chuyến này, hoặc Kết thúc chuyến để giao chuyến sau (đơn đã trở lại danh sách Lập chuyến mới).`}
          />
        )}
        <StopList stops={trip.stops} orders={byId} startLabel={trip.start.label ?? "Điểm xuất phát"} extra={(o) => <StopActions order={o} carrier={carrier} onFail={setFailing} />} />
        {mobile && finishButton}
      </Flex>
      {failing && (
        <DeliveryFailModal
          open
          order={failing}
          max={settings.maxDeliveryAttempts}
          onClose={() => setFailing(undefined)}
          onConfirm={(reason) => {
            const max = settings.maxDeliveryAttempts;
            const n = (failing.deliveryAttempts ?? 0) + 1;
            failDelivery(failing.id, reason, max);
            if (n < max) afterSave(() => message.info(`Đơn ${failing.code}: giao không thành lần ${n}/${max} — bấm Giao lại hoặc để chuyến sau (đơn trở lại danh sách Lập chuyến mới).`));
            else afterSave(() => message.warning(`Đơn ${failing.code}: hết ${max} lần giao — chuyển Đang hoàn về.`));
            setFailing(undefined);
          }}
        />
      )}
    </Card>
  );
}
