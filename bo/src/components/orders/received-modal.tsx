import { Alert, Flex, Form, Modal, Typography } from "antd";
import { MoneyInput } from "@/components/money-input";
import { formatMoney } from "@/lib/format";
import { depositLabel, paidAmount } from "@/lib/orders/labels";
import { waitingPayment } from "@/lib/orders/steps";
import type { Order } from "@/lib/orders/types";

// Xác nhận đã thanh toán: xem và sửa số tiền thực nhận (khách chuyển thiếu / dư) trước khi ghi
export function ReceivedModal({ open, order, onClose, onConfirm }: { open: boolean; order: Order; onClose: () => void; onConfirm: (received: number) => void }) {
  const [form] = Form.useForm<{ received: number }>();
  const due = waitingPayment(order)?.amount ?? 0;
  const received = Number(Form.useWatch("received", form) ?? due) || 0;
  const left = order.total - paidAmount(order) - received;
  return (
    <Modal open={open} title={`Xác nhận đã nhận tiền đơn ${order.code}`} okText="Xác nhận đã nhận" cancelText="Quay lại" onCancel={onClose} onOk={() => form.submit()} destroyOnHidden>
      <Flex justify="space-between" style={{ marginBottom: 12 }}>
        <Typography.Text type="secondary">Tổng đơn</Typography.Text>
        <Typography.Text strong className="tabular">
          {formatMoney(order.total)}
        </Typography.Text>
      </Flex>
      <Form form={form} layout="vertical" initialValues={{ received: due }} onFinish={(v) => onConfirm(Math.round(v.received))}>
        <Form.Item
          name="received"
          label="Số tiền đã nhận"
          extra={`${order.paymentPlan === "deposit" ? depositLabel(order) : "Trả đủ"}: ${formatMoney(due)}. Khách chuyển khác số này thì sửa lại.`}
          rules={[{ required: true, type: "number", min: 1, message: "Nhập số tiền đã nhận." }]}
        >
          <MoneyInput autoFocus aria-label="Số tiền đã nhận" />
        </Form.Item>
      </Form>
      <Alert
        role="status"
        showIcon
        type={left < 0 ? "warning" : "info"}
        title={left > 0 ? `Còn thu ${formatMoney(left)} khi giao` : left < 0 ? `Khách trả dư ${formatMoney(-left)}, cần hoàn lại` : "Khách đã trả đủ"}
      />
    </Modal>
  );
}
