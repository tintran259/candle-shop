import { EditOutlined } from "@ant-design/icons";
import { App, Button, Form, Input, Modal, Typography } from "antd";
import { useState } from "react";
import { setOrderGeo } from "@/hooks/use-delivery";
import { parseCoords } from "@/lib/delivery/coords";
import { searchMap } from "@/lib/delivery/links";
import { afterSave } from "@/lib/local-store";
import type { Order } from "@/lib/orders/types";

// Nhập vị trí đơn bằng tay khi bản đồ không tìm được / tìm lệch: mở địa chỉ trên Google Maps, chép tọa độ rồi dán vào
export function ManualGeo({ order }: { order: Order }) {
  const { message } = App.useApp();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const point = parseCoords(text);
  const close = () => {
    setOpen(false);
    setText("");
  };
  const save = () => {
    if (!point) return;
    void setOrderGeo(order.id, { ...point, source: "manual", address: order.shippingAddress });
    afterSave(() => message.success(`Đã lưu vị trí đơn ${order.code}`));
    close();
  };
  return (
    <>
      <Button size="small" icon={<EditOutlined />} onClick={() => setOpen(true)}>
        Nhập vị trí
      </Button>
      <Modal open={open} title={`Vị trí đơn ${order.code}`} okText="Lưu vị trí" cancelText="Hủy" okButtonProps={{ disabled: !point }} onOk={save} onCancel={close} destroyOnHidden>
        <Typography.Paragraph>
          Mở{" "}
          <a href={searchMap(order.shippingAddress)} target="_blank" rel="noreferrer">
            địa chỉ này trên Google Maps
          </a>
          , bấm chuột phải (điện thoại: nhấn giữ) vào đúng chỗ, chép dãy tọa độ rồi dán vào đây.
        </Typography.Paragraph>
        <Form layout="vertical">
          <Form.Item
            label="Tọa độ hoặc link Google Maps"
            htmlFor={`geo-${order.id}`}
            validateStatus={text.trim() && !point ? "error" : undefined}
            help={text.trim() && !point ? "Chưa đọc được tọa độ ở Việt Nam. Link rút gọn thì mở ra rồi chép tọa độ." : undefined}
          >
            <Input id={`geo-${order.id}`} autoFocus value={text} onChange={(e) => setText(e.target.value)} onPressEnter={save} placeholder="VD: 10.7769, 106.7009" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
