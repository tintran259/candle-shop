import { Alert, App, Flex, Modal, Radio, Spin, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { cancelDuplicate } from "@/hooks/order-write";
import { useOrderList } from "@/hooks/orders-store";
import { phoneKey } from "@/lib/customers/stats";
import { formatMoney } from "@/lib/format";
import { statusOf } from "@/lib/orders/labels";
import { originalCandidates } from "@/lib/orders/duplicates";
import type { Order } from "@/lib/orders/types";

// Hủy đơn Hoàn tất do nhập trùng (docs/pages/orders.md#đơn-nhập-trùng): chọn đơn đúng của cùng khách rồi xác nhận. Chờ BE xong mới đóng
export function DuplicateModal({ order, onClose }: { order: Order; onClose: () => void }) {
  const { message } = App.useApp();
  const phone = phoneKey(order.customer.phone);
  const { orders, loading } = useOrderList({ phone }, (all) => all.filter((o) => phoneKey(o.customer.phone) === phone));
  const list = originalCandidates(order, orders);
  const [picked, setPicked] = useState<string>();
  const [saving, setSaving] = useState(false);
  // Chọn sẵn đơn giống hệt sản phẩm; không có thì để người dùng tự chọn
  const chosen = list.find((x) => x.order.id === picked) ?? (picked ? undefined : list.find((x) => x.same));

  const confirm = async () => {
    if (!chosen || saving) return;
    setSaving(true);
    try {
      const restored = await cancelDuplicate(order, chosen.order);
      message.success(`Đã hủy đơn ${order.code} do nhập trùng${restored ? `, hoàn ${restored} nguyên liệu về Kho` : ""}`);
      onClose();
    } catch (e) {
      setSaving(false);
      message.error(`Chưa hủy được đơn: ${e instanceof Error ? e.message : "có lỗi, thử lại."}`);
    }
  };

  return (
    <Modal
      open
      title={`Hủy đơn ${order.code} do nhập trùng?`}
      okText="Hủy do nhập trùng"
      okButtonProps={{ danger: true, disabled: !chosen, loading: saving }}
      cancelText="Quay lại"
      cancelButtonProps={{ disabled: saving }}
      onCancel={() => !saving && onClose()}
      onOk={confirm}
    >
      <Alert
        type="warning"
        showIcon
        style={{ marginBottom: 16 }}
        title="Chỉ dùng khi thực tế chỉ làm và giao một lần"
        description="Đơn này chuyển sang Đã hủy: không tính doanh thu, lãi, số đã bán; nguyên liệu đã trừ hoàn về Kho, trả lại lượt mã giảm giá. Không khôi phục lại được."
      />
      <Typography.Text strong>Trùng với đơn nào?</Typography.Text>
      {loading && !list.length ? (
        <Flex justify="center" style={{ padding: 24 }}>
          <Spin />
        </Flex>
      ) : list.length ? (
        <Radio.Group value={chosen?.order.id} onChange={(e) => setPicked(e.target.value as string)} disabled={saving} style={{ display: "block", maxHeight: 280, overflowY: "auto", marginTop: 8 }}>
          <Flex vertical gap={10}>
            {list.map(({ order: o, same }) => (
              <Radio key={o.id} value={o.id}>
                <Flex vertical>
                  <Flex gap={8} align="center" wrap>
                    <Typography.Text strong className="tabular">
                      {o.code}
                    </Typography.Text>
                    <Typography.Text className="tabular">{formatMoney(o.total)}</Typography.Text>
                    {same && (
                      <Tag color="gold" style={{ marginInlineEnd: 0 }}>
                        Giống sản phẩm
                      </Tag>
                    )}
                  </Flex>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {dayjs(o.createdAt).format("HH:mm DD/MM/YYYY")} · {statusOf(o.status, o).label} · {o.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")}
                  </Typography.Text>
                </Flex>
              </Radio>
            ))}
          </Flex>
        </Radio.Group>
      ) : (
        <Typography.Paragraph type="secondary" style={{ margin: "8px 0 0" }}>
          Khách này không có đơn nào khác — đơn này không phải nhập trùng.
        </Typography.Paragraph>
      )}
      {chosen && !chosen.same && <Alert type="error" showIcon style={{ marginTop: 12 }} title="Hai đơn khác sản phẩm hoặc số lượng — kiểm tra kỹ trước khi hủy." />}
    </Modal>
  );
}
