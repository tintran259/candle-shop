import { ArrowRightOutlined } from "@ant-design/icons";
import { App, Button, Flex, Typography } from "antd";
import { useState } from "react";
import { useQuickSteps } from "@/hooks/use-quick-steps";
import { statusOf } from "@/lib/orders/labels";
import type { Order } from "@/lib/orders/types";

const Lines = ({ items }: { items: { order: Order; reason: string }[] }) => (
  <ul style={{ margin: "4px 0 0", paddingInlineStart: 18 }}>
    {items.map(({ order, reason }) => (
      <li key={order.id}>
        <span className="tabular">{order.code}</span>: {reason}
      </li>
    ))}
  </ul>
);

// Thanh đơn đã chọn: chuyển mọi đơn sang bước kế tiếp, xem trước đơn nào chuyển / đơn nào phải mở riêng (tiền, mã vận đơn, thiếu hàng)
export function BulkSteps({ orders, onDone }: { orders: Order[]; onDone: () => void }) {
  const { modal, message } = App.useApp();
  const { plan, run } = useQuickSteps(orders);
  const [busy, setBusy] = useState(false);
  const { ready, skipped } = plan;
  const groups = [...new Set(ready.map((x) => x.label))].map((label) => `${ready.filter((x) => x.label === label).length} đơn: ${label}`);

  const go = async () => {
    setBusy(true);
    const failed = await run(ready.map((x) => x.order));
    setBusy(false);
    const done = ready.length - failed.length;
    if (done) message.success(`Đã chuyển bước ${done} đơn.`);
    if (failed.length) modal.error({ title: `${failed.length} đơn chưa chuyển được`, content: <Lines items={failed} />, okText: "Đã hiểu" });
    onDone();
  };
  const ask = () =>
    modal.confirm({
      title: `Chuyển ${ready.length} đơn sang bước tiếp theo?`,
      content: (
        <Flex vertical gap={12}>
          <div>
            {groups.map((g) => (
              <div key={g}>{g}</div>
            ))}
          </div>
          {skipped.length > 0 && (
            <Typography.Text type="secondary">
              Bỏ qua {skipped.length} đơn, mở riêng để xử lý:
              <Lines items={skipped} />
            </Typography.Text>
          )}
        </Flex>
      ),
      okText: "Chuyển bước",
      cancelText: "Quay lại",
      onOk: () => void go(),
    });
  const explain = () => modal.info({ title: "Các đơn đã chọn phải mở riêng", content: <Lines items={skipped} />, okText: "Đã hiểu" });

  return (
    <Button type="primary" icon={<ArrowRightOutlined />} loading={busy} onClick={ready.length ? ask : explain}>
      Chuyển bước
    </Button>
  );
}

// Nút bước kế tiếp ngay trên dòng / thẻ đơn
export function RowStep({ order, label, run }: { order: Order; label?: string; run: (list: Order[]) => Promise<{ reason: string }[]> }) {
  const { message } = App.useApp();
  const [busy, setBusy] = useState(false);
  if (!label) return null;
  const go = async () => {
    setBusy(true);
    const [failed] = await run([order]);
    setBusy(false);
    if (failed) message.error(`Đơn ${order.code}: ${failed.reason}`);
    else message.success(`Đơn ${order.code}: đã xong bước ${label}`);
  };
  return (
    <Button
      size="small"
      className="row-step"
      loading={busy}
      aria-label={`${label} — đơn ${order.code}`}
      title={`Đang ${statusOf(order.status, order).label}`}
      onClick={(e) => {
        // Không mở chi tiết đơn khi bấm nút trên dòng
        e.stopPropagation();
        void go();
      }}
    >
      {label}
    </Button>
  );
}
