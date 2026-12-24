import { Form, Input, Modal } from "antd";
import { ImageUpload } from "@/components/form/image-upload";
import { FREE_FIRST } from "@/lib/crop";
import { MoneyInput } from "@/components/money-input";
import type { OrdersApi } from "@/hooks/use-orders";
import { uploadImages } from "@/lib/image";
import { useSaving } from "@/hooks/use-saving";
import { formatMoney } from "@/lib/format";
import { overpaid, paidAmount } from "@/lib/orders/labels";
import type { Order, Refund } from "@/lib/orders/types";

type Values = Pick<Refund, "amount" | "images" | "note">;
// overpaid: hoàn phần khách trả dư sau khi sửa đơn bớt hàng; không có = hoàn khi hủy đơn
type Props = { open: boolean; order: Order; api: OrdersApi; onClose: () => void; overpaid?: boolean };

// Ghi nhận đã hoàn tiền: bắt buộc có ảnh chứng từ
export function RefundModal({ open, order, api, onClose, overpaid: extra }: Props) {
  const [form] = Form.useForm<Values>();
  const paid = extra ? overpaid(order) : paidAmount(order);

  const { saving, run } = useSaving();

  const finish = async (v: Values) => {
    const work = async () => {
      const images = await uploadImages(v.images, "orders", `Hoàn tiền ${order.code}`);
      const refund = { amount: Math.round(v.amount), images, note: v.note?.trim() || undefined };
      await (extra ? api.refundPart(order.id, refund) : api.recordRefund(order.id, refund));
    };
    if (await run(work, `Đã ghi nhận hoàn ${formatMoney(v.amount)}`)) onClose();
  };

  return (
    <Modal
      open={open}
      title={`Ghi nhận hoàn tiền đơn ${order.code}`}
      okText="Ghi nhận"
      cancelText="Quay lại"
      onCancel={() => !saving && onClose()}
      onOk={() => form.submit()}
      okButtonProps={{ loading: saving }}
      destroyOnHidden
    >
      <Form form={form} disabled={saving} layout="vertical" initialValues={{ amount: extra ? paid : order.refundDue, images: [] }} onFinish={finish}>
        <Form.Item name="amount" label="Số tiền đã hoàn" rules={[{ required: true, type: "number", min: 1000, max: paid, message: `Nhập số tiền, tối đa ${formatMoney(paid)}.` }]}>
          <MoneyInput />
        </Form.Item>
        <Form.Item name="images" label="Ảnh chứng từ" rules={[{ required: true, type: "array", min: 1, message: "Thêm ít nhất một ảnh chứng từ." }]}>
          <ImageUpload aspects={FREE_FIRST} cropHint="trong hồ sơ đơn" />
        </Form.Item>
        <Form.Item name="note" label="Ghi chú" style={{ marginBottom: 0 }}>
          <Input.TextArea autoSize={{ minRows: 2, maxRows: 4 }} placeholder="VD: Chuyển khoản Vietcombank, mã giao dịch…" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
