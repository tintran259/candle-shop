import { Flex, Grid, Tabs, Typography } from "antd";
import { DeliveryPlanner } from "@/components/delivery/delivery-planner";
import { OrderDetailHost } from "@/components/orders/order-detail-host";
import { TripList } from "@/components/delivery/trip-list";
import { TripRun } from "@/components/delivery/trip-run";
import { ListPageSkeleton, ToolbarSkeleton } from "@/components/skeletons";
import { useDeliveryTrips } from "@/hooks/use-delivery";
import { useOrders } from "@/hooks/use-orders";
import { useEnsureOrders } from "@/hooks/orders-store";
import { useSettings } from "@/hooks/use-settings";
import { SELF_CARRIER } from "@/lib/delivery/types";
import { useTitle } from "@/lib/use-title";

// Bán hàng › Giao đơn (docs/pages/delivery.md): đơn Shop tự giao — lập chuyến theo thứ tự ngắn nhất (bản đồ OpenStreetMap), đi giao từng đơn trên điện thoại
export function DeliveriesPage() {
  useTitle("Giao đơn");
  const { trips, loading } = useDeliveryTrips();
  const orders = useOrders();
  const ordersLoading = orders.loading;
  // Chuyến có thể chứa đơn đã giao xong (không còn trong kho đơn đang xử lý) — tải thêm các đơn đó
  useEnsureOrders(trips.flatMap((t) => t.stops.map((s) => s.orderId)));
  const { settings } = useSettings();
  const carrier = settings.carriers.find((c) => c.id === SELF_CARRIER)?.name ?? "Shop tự giao";
  const active = trips.filter((t) => t.status === "active");
  const saved = trips.filter((t) => t.status === "planned").length;
  const mobile = Grid.useBreakpoint().md === false;

  if (loading || ordersLoading) return <ListPageSkeleton label="Đang tải đơn giao…" toolbar={<ToolbarSkeleton rows={[{ fields: [{ width: 160 }, { width: 160 }] }]} />} />;

  return (
    <Flex vertical gap={16}>
      <div>
        <Typography.Title level={3} style={{ marginBottom: 4 }}>
          Giao đơn
        </Typography.Title>
        <Typography.Text type="secondary">
          {mobile
            ? "Chọn đơn Shop tự giao → xếp thứ tự giao ngắn nhất."
            : "Đơn Shop tự giao đang Chờ giao: chọn đơn, chọn điểm xuất phát — hệ thống xếp thứ tự giao có quãng đường ngắn nhất (xe máy)."}
        </Typography.Text>
      </div>
      {active.map((t) => (
        <TripRun key={t.id} trip={t} carrier={carrier} />
      ))}
      <Tabs
        items={[
          { key: "plan", label: "Lập chuyến mới", children: <DeliveryPlanner carrier={carrier} /> },
          { key: "trips", label: `Chuyến đã lưu${saved ? ` (${saved})` : ""}`, children: <TripList carrier={carrier} /> },
        ]}
      />
      {/* Bấm mã đơn: chi tiết đơn mở ngay trên trang này (?order=id), đóng thì ở lại Giao đơn */}
      <OrderDetailHost api={orders} />
    </Flex>
  );
}
