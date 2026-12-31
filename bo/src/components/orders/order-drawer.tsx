import { App, Button, Col, Drawer, Flex, Grid, Result, Row, Tag, Typography } from "antd";
import { useDeferredValue, useState } from "react";
import { CancelModal } from "@/components/orders/cancel-modal";
import { PrintMenu } from "@/components/orders/order-print";
import { OrderProcess } from "@/components/orders/order-process";
import { CustomerSection } from "@/components/orders/order-customer";
import { PaymentSection } from "@/components/orders/order-payment";
import { HistorySection } from "@/components/orders/order-history";
import { ComplaintsSection, ItemsSection, NotesSection } from "@/components/orders/order-sections";
import { OrderGreetingsSection } from "@/components/greetings/order-greetings";
import { OrderDetailSkeleton } from "@/components/skeletons";
import type { OrdersApi } from "@/hooks/use-orders";
import { addFromOrder } from "@/hooks/use-cancelled-products";
import { releaseDiscount } from "@/hooks/use-discounts";
import { consumedCount, restoreOrder } from "@/hooks/use-inventory";
import { keepReady, returnReady } from "@/hooks/use-products";
import { REMOTE } from "@/lib/data-mode";
import { WholesaleTag } from "@/components/orders/order-view";
import type { Order } from "@/lib/orders/types";
import { afterSave } from "@/lib/local-store";
import { useDrawerTarget } from "@/lib/use-open-param";

// open: có id đơn trên URL. Đang tải → khung xương; tải xong mà không có đơn → báo không tìm thấy
type Props = { open: boolean; order?: Order; api: OrdersApi; onClose: () => void; onEdit?: (id: string) => void };

// Chi tiết đơn. Màn rộng chia 2 cột: trái là nội dung đơn (sản phẩm, lịch sử),
// phải là thông tin tra cứu nhanh (thanh toán, khách, ghi chú). Thao tác nằm ở thẻ tiến trình trên cùng.
export function OrderDrawer({ open, order, api, onClose, onEdit }: Props) {
  const { message } = App.useApp();
  const screens = Grid.useBreakpoint();
  const [cancelOpen, setCancelOpen] = useState(false);
  // Mỗi lần mở hộp Hủy đơn là một form mới (lý do, lỗi do ai, tiền hoàn của đơn trước không nằm lại)
  const { key: cancelKey } = useDrawerTarget(cancelOpen ? (order?.id ?? null) : null);
  const width = screens.xl ? 1080 : screens.lg ? 920 : "100%";
  // Mở đơn mới: drawer trượt ra ngay với khung xương, nội dung chi tiết (nặng) render sau ở chế độ
  // ưu tiên thấp — React chia nhỏ việc render nên không chặn hiệu ứng trượt. Mở lại đúng đơn cũ thì hiện ngay.
  const readyId = useDeferredValue(order?.id, undefined);
  const ready = !!order && readyId === order.id;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={
        !api.loading &&
        order && (
          <Flex align="baseline" gap={8} wrap>
            <Typography.Text strong copyable={{ text: order.code, tooltips: ["Sao chép mã đơn", "Đã sao chép"] }} className="tabular" style={{ fontSize: 16 }}>
              Đơn {order.code}
            </Typography.Text>
            <Typography.Text type="secondary" style={{ fontWeight: 400 }}>
              · {order.customer.name}
            </Typography.Text>
            <WholesaleTag order={order} />
            {order.isTest && <Tag>Đơn thử</Tag>}
          </Flex>
        )
      }
      size={width}
      extra={!api.loading && order && <PrintMenu orders={[order]} />}
      styles={{ header: { background: "#fff" }, body: { padding: screens.md ? 24 : 16 } }}
    >
      {(api.loading || (order && !ready)) && <OrderDetailSkeleton />}
      {!api.loading && !order && (
        <Result status="404" title="Không tìm thấy đơn hàng" subTitle="Đơn có thể đã bị xóa hoặc đường dẫn không đúng." extra={<Button onClick={onClose}>Về danh sách đơn</Button>} />
      )}
      {!api.loading && order && ready && (
        <Flex vertical gap={16}>
          <OrderProcess order={order} api={api} onCancel={() => setCancelOpen(true)} onEdit={onEdit && (() => onEdit(order.id))} />
          <Row gutter={[16, 16]}>
            <Col xs={24} lg={15}>
              <Flex vertical gap={16}>
                <ItemsSection order={order} />
                <OrderGreetingsSection order={order} />
                <ComplaintsSection order={order} />
                <HistorySection order={order} />
              </Flex>
            </Col>
            <Col xs={24} lg={9}>
              <Flex vertical gap={16}>
                <PaymentSection order={order} api={api} />
                <CustomerSection order={order} api={api} />
                <NotesSection key={order.id} order={order} api={api} />
              </Flex>
            </Col>
          </Row>
        </Flex>
      )}

      {order && (
        <CancelModal
          key={cancelKey}
          open={cancelOpen}
          order={order}
          onClose={() => setCancelOpen(false)}
          onConfirm={(input) => {
            const { reason, outcome } = input;
            // Chế độ BE: BE hoàn Kho, tạo sản phẩm hủy đơn, trả lượt mã — BO chỉ đếm để báo
            // Lưu trên trình duyệt: cất lại nến trưng bày đã làm / trả số đã lấy
            if (!REMOTE && outcome === "stocked") keepReady(order);
            if (!REMOTE && outcome === "returned") returnReady(order);
            const kept = outcome === "stocked" ? order.items.filter((i) => i.productId && !i.custom).reduce((n, i) => n + i.quantity, 0) : 0;
            const restored = outcome === "returned" ? (REMOTE ? consumedCount(order.code) : restoreOrder(order.code)) : 0;
            const stocked = outcome === "stocked" ? (REMOTE ? order.items.filter((i) => i.custom).length : addFromOrder(order, reason)) : 0;
            api.cancel(order.id, input);
            if (order.discountCode && !REMOTE) releaseDiscount(order.discountCode);
            setCancelOpen(false);
            const parts = [
              stocked && `${stocked} sản phẩm thủ công chuyển sang Sản phẩm hủy đơn`,
              kept && `${kept} cây trưng bày cộng vào hàng có sẵn`,
              outcome === "stocked" && order.items.some((i) => i.unit) && "nguyên liệu bán lại hoàn về Kho",
            ].filter(Boolean);
            if (parts.length) afterSave(() => message.success(`Đã hủy đơn ${order.code}, ${parts.join(", ")}`));
            else afterSave(() => message.success(restored ? `Đã hủy đơn ${order.code}, hoàn ${restored} nguyên liệu về Kho` : `Đã hủy đơn ${order.code}`));
          }}
        />
      )}
    </Drawer>
  );
}
