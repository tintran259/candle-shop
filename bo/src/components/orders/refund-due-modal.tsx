import { Form, Modal, Typography } from "antd";
import { MoneyInput } from "@/components/money-input";
import { setRefundDue } from "@/hooks/order-refund-due";
import { formatMoney } from "@/lib/format";
import { faultLabels, paidAmount, refundFor } from "@/lib/orders/labels";
import type { Order } from "@/lib/orders/types";

export function RefundDueModal({ open, order, onClose }: { open: boolean; order: Order; onClose: () => void }) {
  const [form] = Form.useForm<{ amount: number }>();
  const amount = Form.useWatch("amount", form) ?? 0;
  const paid = paidAmount(order);
  const suggest = order.cancelFault ? refundFor(order, order.cancelFault) : paid;
  return (
    <Modal
      open={open}
      title="Đổi số tiền hoàn cho khách"
      okText={amount ? `Hoàn ${formatMoney(amount)}` : "Không hoàn tiền"}
      cancelText="Quay lại"
      onCancel={onClose}
      onOk={() => form.submit()}
      destroyOnHidden
    >
      <Typography.Paragraph type="secondary" style={{ fontSize: 13 }}>
        Khách đã trả {formatMoney(paid)}
        {order.cancelFault ? ` · ${faultLabels[order.cancelFault]}, gợi ý hoàn ${formatMoney(suggest)}` : ""}. Nhập 0 nếu thỏa thuận không hoàn.
      </Typography.Paragraph>
      <Form
        form={form}
        layout="vertical"
        initialValues={{ amount: order.refundDue ?? 0 }}
        onFinish={(v) => {
          void setRefundDue(order.id, Math.round(v.amount ?? 0));
          onClose();
        }}
      >
        <Form.Item
          name="amount"
          label="Số tiền hoàn"
          extra={amount ? `Giữ lại ${formatMoney(paid - amount)}.` : `Giữ lại toàn bộ ${formatMoney(paid)}, bỏ nhắc "Cần hoàn".`}
          rules={[{ required: true, type: "number", min: 0, max: paid, message: `Từ 0 tới ${formatMoney(paid)}.` }]}
          style={{ marginBottom: 0 }}
        >
          <MoneyInput min={0} max={paid} autoFocus aria-label="Số tiền hoàn" style={{ width: 200 }} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
