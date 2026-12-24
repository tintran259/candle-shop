import { ArrowRightOutlined, CloseCircleOutlined, CopyOutlined, EditOutlined, InboxOutlined, MessageOutlined, RollbackOutlined, SendOutlined, WarningOutlined } from "@ant-design/icons";
import { Alert, App, Button, Divider, Flex, Grid, Steps, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { Link } from "react-router";
import { DuplicateModal } from "@/components/orders/duplicate-modal";
import { ComplaintModal } from "@/components/orders/order-complaint";
import { DeliveryFailModal, ReceiveBackModal, ResendModal, ShipModal } from "@/components/orders/order-delivery";
import { ShortList } from "@/components/orders/short-list";
import { consumeOrder } from "@/hooks/use-inventory";
import { REMOTE } from "@/lib/data-mode";
import type { OrdersApi } from "@/hooks/use-orders";
import { useSettings } from "@/hooks/use-settings";
import { useStockHold } from "@/hooks/use-stock-hold";
import { formatMoney } from "@/lib/format";
import { needsCost } from "@/lib/costs";
import { canCancelDuplicate } from "@/lib/orders/duplicates";
import { orderEditable } from "@/lib/orders/edit";
import { availableMap, heldBefore, orderNeeds, shortages } from "@/lib/orders/materials";
import { cancelOutcomeLabels, canCancel, deadline, isDeliveryIssue, nextActionOf, nextStatus, remaining, returnConditionLabels, statusMeta, statusOf, stepLabels } from "@/lib/orders/labels";
import { orderFlow, type Order } from "@/lib/orders/types";
import { radius } from "@/theme";
import { dot, stepTime } from "@/components/orders/process-steps";
import { afterSave } from "@/lib/local-store";

type Props = { order: Order; api: OrdersApi; onCancel: () => void; onEdit?: () => void };

// Thẻ tiến trình đầu drawer: trạng thái hiện tại + hạn + nút bước tiếp theo, rồi thanh 6 bước có mốc thời gian
// Điện thoại: 6 bước trên một hàng hẹp — nhãn ngắn để tên bước không dính nhau
const shortSteps: Partial<Record<(typeof orderFlow)[number], string>> = { paid: "Trả tiền", producing: "Làm", ready: "Xong", shipping: "Giao" };

export function OrderProcess({ order, api, onCancel, onEdit }: Props) {
  const { message, modal } = App.useApp();
  // Điện thoại: 6 bước nằm ngang gọn (chỉ ngày), nút xếp lưới — styles/order-process.css
  const mobile = Grid.useBreakpoint().sm === false;
  const { settings } = useSettings();
  const { orders, map, available, source } = useStockHold();
  const [dialog, setDialog] = useState<"fail" | "back" | "resend" | "complaint" | "ship" | "duplicate" | null>(null);
  const meta = statusOf(order.status, order);
  const to = nextStatus(order.status);
  const action = nextActionOf(order);
  const due = deadline(order);
  const left = remaining(order);
  const issue = isDeliveryIssue(order.status);
  const current = orderFlow.indexOf(issue ? "shipping" : (order.status as (typeof orderFlow)[number]));
  // Đơn đã xác nhận mà không đủ nguyên liệu để làm (tính cả phần giữ cho đơn xác nhận trước)
  const lacking = order.status === "paid" ? shortages(orderNeeds(order, source), availableMap(map, heldBefore(order, orders, source))) : [];
  // extra: trường ghi kèm khi chuyển bước, vd giá vốn chốt lúc Bắt đầu làm
  const proceed = (extra?: Partial<Order>) => {
    api.advance(order.id, extra);
    afterSave(() => message.success(`Đơn ${order.code}: ${statusOf(to!, order).label}`));
  };

  const goNext = () => {
    if (!to) return;
    const needs = orderNeeds(order, source);
    if (to === "paid") {
      // Tiền đã về thì vẫn cho xác nhận, nhưng báo trước đơn này không giữ đủ nguyên liệu
      const short = shortages(needs, available);
      if (short.length)
        return modal.confirm({
          title: "Không đủ nguyên liệu để giữ cho đơn này",
          content: <ShortList items={short} />,
          okText: "Vẫn xác nhận",
          cancelText: "Quay lại",
          onOk: () => proceed(),
        });
    }
    if (to === "producing") {
      if (lacking.length)
        return modal.warning({ title: "Kho không đủ để bắt đầu làm", content: <ShortList items={lacking} note="Số còn đã trừ phần giữ cho các đơn xác nhận trước." />, okText: "Đã hiểu" });
      // Chế độ BE: BE trừ Kho và chốt giá vốn khi chuyển bước
      if (!REMOTE) consumeOrder(order.code, needs);
      // Chốt giá vốn theo giá nhập lúc trừ Kho
      return proceed({ materialCost: needsCost(needs, map).cost });
    }
    // Giao cho vận chuyển: chọn đơn vị và nhập mã vận đơn
    if (to === "shipping") return setDialog("ship");
    if (to === "completed" && left > 0)
      return modal.confirm({
        title: "Khách đã nhận và đã thu đủ tiền?",
        content: `Hệ thống sẽ ghi nhận đã thu ${formatMoney(left)} còn lại.`,
        okText: "Đã thu đủ, hoàn tất",
        cancelText: "Quay lại",
        onOk: () => proceed(),
      });
    proceed();
  };

  const close = () => setDialog(null);

  return (
    <section aria-label="Tiến trình đơn" className="order-process" style={{ background: "#fff", borderRadius: radius.card }}>
      <Flex justify="space-between" align="flex-start" gap={16} wrap>
        <Flex vertical gap={6} style={{ minWidth: 0, flex: "1 1 320px" }}>
          <Flex align="center" gap={10}>
            <span aria-hidden style={{ width: 10, height: 10, borderRadius: 999, background: dot[order.status], flexShrink: 0 }} />
            <Typography.Title level={4} style={{ margin: 0 }}>
              {meta.label}
            </Typography.Title>
          </Flex>
          <Typography.Text type="secondary">{meta.hint}</Typography.Text>
          {/* Mốc thời gian / tiền: cách nhau bằng khoảng trắng (không dùng dấu chấm — xuống dòng thì chấm bị lơ lửng cuối dòng) */}
          <Flex className="process-meta" align="center" wrap style={{ marginTop: 4 }}>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              Đặt {dayjs(order.createdAt).format("HH:mm DD/MM")}
            </Typography.Text>
            <Typography.Text style={{ fontSize: 13 }}>Làm xong {dayjs(order.readyDate).format("DD/MM")}</Typography.Text>
            {due && due.tone !== "secondary" && (
              <Tag color={due.tone === "danger" ? "error" : "warning"} style={{ marginInlineEnd: 0 }}>
                {due.label}
              </Tag>
            )}
            {lacking.length > 0 && (
              <Tag color="error" style={{ marginInlineEnd: 0 }}>
                Thiếu hàng: {lacking.map(({ m }) => m.name).join(", ")}
              </Tag>
            )}
            {left > 0 && order.status !== "cancelled" && (
              <Typography.Text style={{ fontSize: 13 }}>
                Còn thu <strong className="tabular">{formatMoney(left)}</strong>
              </Typography.Text>
            )}
          </Flex>
        </Flex>

        {(action || issue || canCancel(order.status) || onEdit) && (
          <Flex className="process-actions" gap={8} align="center" wrap>
            {onEdit && orderEditable(order.status) && (
              <Button icon={<EditOutlined />} onClick={onEdit}>
                Sửa đơn
              </Button>
            )}
            {order.status === "completed" && (
              <Button icon={<MessageOutlined />} onClick={() => setDialog("complaint")}>
                Khiếu nại
              </Button>
            )}
            {canCancelDuplicate(order) && (
              <Button danger icon={<CopyOutlined />} onClick={() => setDialog("duplicate")}>
                Hủy do nhập trùng
              </Button>
            )}
            {order.status === "shipping" && (
              <Button icon={<WarningOutlined />} onClick={() => setDialog("fail")}>
                Giao không thành
              </Button>
            )}
            {order.status === "delivery_failed" && (
              <>
                <Button
                  icon={<RollbackOutlined />}
                  onClick={() => {
                    api.startReturn(order.id);
                    afterSave(() => message.success(`Đơn ${order.code}: ${statusMeta.returning.label}`));
                  }}
                >
                  Hoàn về
                </Button>
                <Button
                  type="primary"
                  className="process-main"
                  icon={<SendOutlined />}
                  onClick={() => {
                    api.redeliver(order.id);
                    afterSave(() => message.success(`Đơn ${order.code}: ${statusMeta.shipping.label}`));
                  }}
                >
                  Giao lại
                </Button>
              </>
            )}
            {order.status === "returning" && (
              <Button type="primary" className="process-main" icon={<InboxOutlined />} onClick={() => setDialog("back")}>
                Đã nhận lại hàng
              </Button>
            )}
            {canCancel(order.status) && (
              <Button danger icon={<CloseCircleOutlined />} onClick={onCancel}>
                Hủy đơn
              </Button>
            )}
            {to && action && (
              <Button type="primary" className="process-main" icon={<ArrowRightOutlined />} iconPlacement="end" onClick={goNext}>
                {action}
              </Button>
            )}
            {order.status === "returned" && (
              <Button type="primary" className="process-main" icon={<SendOutlined />} onClick={() => setDialog("resend")}>
                Gửi lại đơn
              </Button>
            )}
          </Flex>
        )}
      </Flex>

      {order.replacementFor && (
        <Alert
          type="info"
          showIcon
          style={{ marginTop: 16 }}
          title={
            <>
              Đơn gửi bù cho khiếu nại của đơn <Link to={`/orders?order=${order.replacementFor.id}`}>{order.replacementFor.code}</Link>
            </>
          }
          description="Giá 0 ₫: không tính vào doanh thu, số đơn, khách hàng; giá vốn vẫn tính vào lãi gộp."
        />
      )}
      {order.status === "delivery_failed" && (
        <Alert type="warning" showIcon style={{ marginTop: 16 }} title={`Giao không thành lần ${order.deliveryAttempts ?? 1}/${settings.maxDeliveryAttempts}`} description={order.deliveryIssue} />
      )}
      {order.status === "returned" && order.returnCondition && (
        <Alert type={order.returnCondition === "good" ? "info" : "warning"} showIcon style={{ marginTop: 16 }} title={returnConditionLabels[order.returnCondition]} description={order.returnNote} />
      )}

      <Divider style={{ margin: mobile ? "16px 0" : "20px 0" }} />

      {order.status === "cancelled" ? (
        <Alert
          type="error"
          showIcon
          title="Đơn đã hủy"
          description={
            <>
              {order.cancelReason}
              {order.cancelOutcome && <div>{order.cancelOutcome === "stocked" ? <Link to="/cancelled-products">{cancelOutcomeLabels.stocked}</Link> : cancelOutcomeLabels.returned}</div>}
            </>
          }
        />
      ) : (
        <Steps
          size="small"
          className={mobile ? "process-steps-compact" : undefined}
          current={current}
          status={issue ? "error" : current === orderFlow.length - 1 ? "finish" : "process"}
          titlePlacement="vertical"
          responsive={!mobile}
          items={orderFlow.map((s) => ({ title: (mobile && shortSteps[s]) || stepLabels[s], content: stepTime(order, s, mobile) }))}
        />
      )}

      <DeliveryFailModal
        open={dialog === "fail"}
        order={order}
        max={settings.maxDeliveryAttempts}
        onClose={close}
        onConfirm={(reason) => {
          api.failDelivery(order.id, reason, settings.maxDeliveryAttempts);
          close();
          afterSave(() => message.warning(`Đã ghi nhận giao không thành đơn ${order.code}`));
        }}
      />
      <ReceiveBackModal
        open={dialog === "back"}
        order={order}
        onClose={close}
        onConfirm={(condition, note, returnFee) => {
          api.receiveReturn(order.id, condition, note, returnFee);
          close();
          afterSave(() => message.success(`Đơn ${order.code}: ${statusMeta.returned.label}`));
        }}
      />
      {dialog === "complaint" && <ComplaintModal open order={order} api={api} onClose={close} />}
      {dialog === "duplicate" && <DuplicateModal order={order} onClose={close} />}
      <ShipModal
        open={dialog === "ship"}
        order={order}
        orders={api.orders}
        carriers={settings.carriers}
        onClose={close}
        onConfirm={(shipment) => {
          api.ship(order.id, shipment);
          close();
          afterSave(() => message.success(`Đơn ${order.code}: ${statusMeta.shipping.label}`));
        }}
      />
      <ResendModal
        open={dialog === "resend"}
        order={order}
        orders={api.orders}
        carriers={settings.carriers}
        fee={settings.resendFee}
        onClose={close}
        onConfirm={(fee, shipment) => {
          api.resend(order.id, fee, shipment);
          close();
          afterSave(() => message.success(`Đã gửi lại đơn ${order.code} qua ${shipment.carrier}`));
        }}
      />
    </section>
  );
}
