import { Alert, Button, Form, Input, Modal, Radio } from "antd";
import { MoneyInput } from "@/components/money-input";
import type { CancelInput } from "@/hooks/use-orders";
import { useInventory } from "@/hooks/use-inventory";
import { hasCustomItems } from "@/lib/cancelled/labels";
import { formatMoney } from "@/lib/format";
import { faultLabels, paidAmount, refundFor } from "@/lib/orders/labels";
import type { CancelFault, CancelOutcome, Order } from "@/lib/orders/types";

// Hủy đơn (docs/pages/orders.md#hủy-đơn): lý do, nến đã làm chưa, lỗi do ai và số tiền hoàn
export function CancelModal({ open, order, onClose, onConfirm }: { open: boolean; order: Order; onClose: () => void; onConfirm: (input: CancelInput) => void }) {
  const [form] = Form.useForm<{ reason: string; outcome?: CancelOutcome; fault?: CancelFault; refund?: number }>();
  const fault = Form.useWatch("fault", form);
  const refund = Form.useWatch("refund", form) ?? 0;
  const { movements } = useInventory();
  const paid = paidAmount(order);
  // Gợi ý theo lỗi (shop hoàn hết, khách giữ phần cọc) — admin sửa được theo thỏa thuận với khách, 0 = không hoàn
  const suggest = fault ? refundFor(order, fault) : 0;
  const crafted = hasCustomItems(order);
  const shelf = order.items.some((i) => i.productId);
  // Nến đã xong thì tự giữ lại để bán, trừ nến hoàn về bị hỏng
  // Chỉ có nguyên liệu bán lại: không phải làm gì, hủy thì hoàn hết về Kho
  const goods = order.items.some((i) => i.unit);
  const resale = goods && order.items.every((i) => i.unit);
  const back = resale && (order.status === "producing" || order.status === "ready" || (order.status === "returned" && order.returnCondition === "good"));
  const finished = !resale && (order.status === "ready" || (order.status === "returned" && order.returnCondition === "good"));
  // Đơn toàn nến có sẵn chỉ cần hỏi khi đã trừ Kho theo công thức
  const ask = !resale && order.status === "producing" && (crafted || movements.some((m) => m.orderCode === order.code && m.type === "order"));
  return (
    <Modal open={open} title={`Hủy đơn ${order.code}?`} okText="Hủy đơn" okButtonProps={{ danger: true }} cancelText="Quay lại" onCancel={onClose} onOk={() => form.submit()} destroyOnHidden>
      {finished && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          title="Nến đã làm xong"
          description={`${[shelf && "Nến trưng bày cộng vào hàng có sẵn của sản phẩm.", crafted && "Nến theo yêu cầu chuyển sang Sản phẩm hủy đơn."].filter(Boolean).join(" ")} Nguyên liệu đã làm nến không hoàn về Kho${goods ? "; nguyên liệu bán lại trong đơn thì hoàn" : ""}.`}
        />
      )}
      {back && <Alert type="info" showIcon style={{ marginBottom: 16 }} title="Nguyên liệu trong đơn hoàn hết về Kho" />}
      {order.status === "returned" && order.returnCondition === "damaged" && (
        <Alert type="info" showIcon style={{ marginBottom: 16 }} title="Nến đã ghi nhận hỏng" description="Không tạo sản phẩm hủy đơn, nguyên liệu không hoàn về Kho." />
      )}
      <Form
        form={form}
        layout="vertical"
        onValuesChange={(changed: { fault?: CancelFault }) => changed.fault && form.setFieldValue("refund", refundFor(order, changed.fault))}
        onFinish={(v) => onConfirm({ reason: v.reason.trim(), outcome: finished ? "stocked" : back ? "returned" : v.outcome, fault: v.fault, refund: v.fault ? (v.refund ?? 0) : undefined })}
      >
        {ask && (
          <Form.Item name="outcome" label="Bạn đã thực hiện làm sản phẩm này chưa?" rules={[{ required: true, message: "Chọn đã làm hay chưa để xử lý Kho." }]}>
            <Radio.Group
              vertical
              options={[
                { value: "returned", label: "Chưa làm, hoàn nguyên liệu về Kho" },
                { value: "stocked", label: crafted ? "Đã làm, chuyển sang Sản phẩm hủy đơn" : "Đã làm xong, giữ lại làm hàng có sẵn" },
                ...(crafted ? [] : [{ value: "consumed", label: "Làm dở hoặc hỏng, không hoàn nguyên liệu" }]),
              ]}
            />
          </Form.Item>
        )}
        {paid > 0 && (
          <Form.Item name="fault" label={`Khách đã trả ${formatMoney(paid)}. Lỗi do ai?`} rules={[{ required: true, message: "Chọn lỗi do ai để tính tiền hoàn." }]}>
            <Radio.Group options={(["customer", "shop"] as const).map((value) => ({ value, label: faultLabels[value] }))} />
          </Form.Item>
        )}
        {paid > 0 && fault && (
          <Form.Item
            name="refund"
            label="Số tiền hoàn cho khách"
            extra={
              <>
                {refund ? `Hoàn ${formatMoney(refund)}, giữ lại ${formatMoney(paid - refund)}.` : `Không hoàn tiền, giữ lại ${formatMoney(paid)}.`}
                {refund !== suggest && (
                  <Button type="link" size="small" style={{ paddingInline: 6, height: "auto" }} onClick={() => form.setFieldValue("refund", suggest)}>
                    Gợi ý {formatMoney(suggest)}
                  </Button>
                )}
              </>
            }
            rules={[{ type: "number", min: 0, max: paid, message: `Từ 0 tới ${formatMoney(paid)}.` }]}
          >
            <MoneyInput min={0} max={paid} aria-label="Số tiền hoàn cho khách" style={{ width: 200 }} />
          </Form.Item>
        )}
        <Form.Item name="reason" label="Lý do hủy" rules={[{ required: true, whitespace: true, message: "Nhập lý do hủy." }]} style={{ marginBottom: 0 }}>
          <Input.TextArea autoFocus autoSize={{ minRows: 2, maxRows: 4 }} placeholder="VD: Khách đổi ý, hết nguyên liệu…" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
