import {
  BarcodeOutlined,
  CalendarOutlined,
  CarOutlined,
  CopyOutlined,
  EditOutlined,
  EnvironmentOutlined,
  ExportOutlined,
  MailOutlined,
  MessageOutlined,
  PhoneOutlined,
  RightOutlined,
} from "@ant-design/icons";
import { App, Avatar, Button, Divider, Flex, Tag, Typography } from "antd";
import { Tooltip } from "@/components/tooltip";
import dayjs from "dayjs";
import { useState } from "react";
import { Link } from "react-router";
import { FormSection } from "@/components/form/form-section";
import { InfoRow } from "@/components/info-row";
import { ShipModal } from "@/components/orders/order-delivery";
import { CapacityDatePicker } from "@/components/orders/ready-date";
import { useCustomers } from "@/hooks/use-customers";
import { useOrderList } from "@/hooks/orders-store";
import type { OrdersApi } from "@/hooks/use-orders";
import { useSettings } from "@/hooks/use-settings";
import { useWorkshop } from "@/hooks/use-workshop";
import { candleCount } from "@/lib/capacity";
import { formatMoney, initials } from "@/lib/format";
import { failedDeliveries, shippingName } from "@/lib/orders/labels";
import type { Order } from "@/lib/orders/types";
import { brand } from "@/theme";
import { afterSave } from "@/lib/local-store";
import { useDrawerTarget } from "@/lib/use-open-param";

const digits = (s: string) => s.replace(/\D/g, "");

// Khách hàng: ai, liên hệ thế nào, đã mua bao nhiêu lần; rồi giao tới đâu, khi nào
export function CustomerSection({ order, api }: { order: Order; api: OrdersApi }) {
  const { message } = App.useApp();
  const workshop = useWorkshop(order.id);
  const candles = candleCount(order.items);
  const { customer } = order;
  const phone = digits(customer.phone);
  // Hồ sơ khách cùng số điện thoại (trang Khách hàng)
  const profile = useCustomers().customers.find((c) => digits(c.phone) === phone);

  // Các đơn cùng số điện thoại (BE lọc theo SĐT)
  const { orders: same } = useOrderList({ phone }, (all) => all.filter((o) => digits(o.customer.phone) === phone));
  // Lịch sử mua: bỏ đơn đã hủy, nhưng luôn tính đơn đang xem
  const history = [order, ...same.filter((o) => o.id !== order.id && o.status !== "cancelled")];
  const spent = history.filter((o) => o.status === "completed").reduce((s, o) => s + o.total, 0);
  const returning = history.length > 1;
  const failures = failedDeliveries([order, ...same.filter((o) => o.id !== order.id)]);
  // Chỉ đổi ngày làm xong khi xưởng chưa làm xong
  const editable = ["pending", "paid", "producing"].includes(order.status);
  // Sửa đơn vị / mã vận đơn khi hàng còn trên đường
  const { settings } = useSettings();
  const [shipEdit, setShipEdit] = useState(false);
  const { key: shipKey } = useDrawerTarget(shipEdit ? order.id : null);
  const shipEditable = ["shipping", "delivery_failed", "returning"].includes(order.status);
  const { shipment } = order;

  const copy = (text: string, what: string) => {
    navigator.clipboard?.writeText(text).then(
      () => message.success(`Đã sao chép ${what}`),
      () => message.error("Trình duyệt chặn sao chép"),
    );
  };

  return (
    <FormSection title="Khách hàng">
      <Flex gap={12} align="center">
        <Avatar size={48} style={{ background: brand.emberLight, color: brand.emberDark, fontWeight: 600, flexShrink: 0 }}>
          {initials(customer.name)}
        </Avatar>
        <Flex vertical gap={4} style={{ minWidth: 0 }}>
          <Flex gap={8} align="baseline" wrap>
            <Typography.Text strong style={{ fontSize: 16 }}>
              {customer.name}
            </Typography.Text>
            {profile && (
              <Link to={`/customers?customer=${profile.id}`} className="more-link" style={{ fontSize: 13 }}>
                Hồ sơ <RightOutlined style={{ fontSize: 10 }} />
              </Link>
            )}
          </Flex>
          <Flex gap={6} wrap align="center">
            <Tag color={returning ? "green" : "blue"} style={{ marginInlineEnd: 0 }}>
              {returning ? "Khách quen" : "Khách mới"}
            </Tag>
            {profile?.blocked && (
              <Tooltip title={profile.blockReason}>
                <Tag color="red" style={{ marginInlineEnd: 0 }}>
                  Đã chặn
                </Tag>
              </Tooltip>
            )}
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {history.length} đơn{spent ? ` · đã mua ${formatMoney(spent)}` : ""}
            </Typography.Text>
            {failures > 0 && (
              <Tag color="red" style={{ marginInlineEnd: 0 }}>
                Giao lỗi {failures} lần
              </Tag>
            )}
          </Flex>
        </Flex>
      </Flex>

      {/* Liên hệ nhanh — nút đủ lớn để bấm trên điện thoại */}
      <Flex gap={8} style={{ marginTop: 16 }}>
        <Button icon={<PhoneOutlined />} href={`tel:${phone}`} style={{ flex: 1 }}>
          Gọi
        </Button>
        <Button icon={<MessageOutlined />} href={`https://zalo.me/${phone}`} target="_blank" rel="noopener noreferrer" style={{ flex: 1 }}>
          Zalo
        </Button>
        {customer.email && (
          <Button icon={<MailOutlined />} href={`mailto:${customer.email}?subject=${encodeURIComponent(`Đơn ${order.code}`)}`} style={{ flex: 1 }}>
            Email
          </Button>
        )}
      </Flex>

      <Flex vertical gap={14} style={{ marginTop: 16 }}>
        <InfoRow icon={<PhoneOutlined />} label="Số điện thoại">
          <Flex align="center" gap={4}>
            <Typography.Text strong className="tabular">
              {customer.phone}
            </Typography.Text>
            <Tooltip title="Sao chép số điện thoại">
              <Button type="text" size="small" icon={<CopyOutlined />} aria-label="Sao chép số điện thoại" onClick={() => copy(phone, "số điện thoại")} />
            </Tooltip>
          </Flex>
        </InfoRow>
        {/* Khách không có email thì không hiện dòng trống */}
        {customer.email && (
          <InfoRow icon={<MailOutlined />} label="Email">
            <Typography.Text ellipsis>{customer.email}</Typography.Text>
          </InfoRow>
        )}
      </Flex>

      <Divider style={{ margin: "18px 0 14px" }} />
      <Typography.Text type="secondary" strong style={{ display: "block", fontSize: 12, marginBottom: 12, letterSpacing: "0.04em" }}>
        GIAO HÀNG
      </Typography.Text>
      <Flex vertical gap={14}>
        <InfoRow icon={<EnvironmentOutlined />} label="Địa chỉ nhận">
          <Typography.Text>{order.shippingAddress}</Typography.Text>
          {/* Hai nút chia đều bề ngang cột nội dung (tối đa 360px) */}
          <Flex gap={8} style={{ marginTop: 8, maxWidth: 360 }}>
            <Button icon={<CopyOutlined />} onClick={() => copy(`${customer.name} – ${customer.phone} – ${order.shippingAddress}`, "thông tin giao hàng")} style={{ flex: 1 }}>
              Sao chép
            </Button>
            <Button
              icon={<EnvironmentOutlined />}
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.shippingAddress)}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ flex: 1 }}
            >
              Mở bản đồ
            </Button>
          </Flex>
        </InfoRow>
        {/* Hình thức + đơn vị vận chuyển gộp một dòng; mỗi dòng có icon để thẳng cột với Địa chỉ nhận */}
        <InfoRow icon={<CarOutlined />} label="Hình thức giao">
          <Typography.Text>
            {shippingName(order)}
            {(shipment || order.carrier) && <Typography.Text type="secondary"> · {shipment?.carrier ?? order.carrier?.name}</Typography.Text>}
          </Typography.Text>
        </InfoRow>
        <InfoRow icon={<CalendarOutlined />} label="Ngày làm xong">
          {editable ? (
            <CapacityDatePicker
              workshop={workshop}
              candles={candles}
              aria-label="Ngày làm xong"
              format="DD/MM/YYYY"
              allowClear={false}
              value={dayjs(order.readyDate)}
              disabledDate={(d) => d.isBefore(dayjs(), "day")}
              onChange={(d) => {
                if (!d || Array.isArray(d)) return;
                api.reschedule(order.id, d.format("YYYY-MM-DD"));
                // Ngày đã quá công suất: vẫn đổi (chỉ cảnh báo, không chặn), lịch đã tô đỏ ngày đầy
                const day = workshop.at(d.format("YYYY-MM-DD"), candles);
                if (day.over) afterSave(() => message.warning(`Đã đổi sang ${d.format("DD/MM")} — ngày này vượt công suất: ${day.load}/${day.capacity} cây. Nhớ báo khách.`));
                else afterSave(() => message.success(`Đã đổi ngày làm xong sang ${d.format("DD/MM")} — nhớ báo khách.`));
              }}
              style={{ width: "100%", maxWidth: 200, marginTop: 4 }}
            />
          ) : (
            <Typography.Text>{dayjs(order.readyDate).format("DD/MM/YYYY")}</Typography.Text>
          )}
        </InfoRow>
        {shipment && (
          <InfoRow icon={<BarcodeOutlined />} label="Mã vận đơn">
            <Flex align="center" gap={4} wrap>
              {shipment.trackingCode ? (
                <>
                  <Typography.Text strong className="tabular">
                    {shipment.trackingCode}
                  </Typography.Text>
                  <Tooltip title="Sao chép mã vận đơn">
                    <Button type="text" size="small" icon={<CopyOutlined />} aria-label="Sao chép mã vận đơn" onClick={() => copy(shipment.trackingCode!, "mã vận đơn")} />
                  </Tooltip>
                  {shipment.trackingUrl && (
                    <Button size="small" icon={<ExportOutlined />} href={shipment.trackingUrl} target="_blank" rel="noopener noreferrer">
                      Tra cứu
                    </Button>
                  )}
                </>
              ) : (
                <Typography.Text type="secondary">Không có</Typography.Text>
              )}
              {shipEditable && (
                <Button size="small" type="text" icon={<EditOutlined />} aria-label="Sửa vận chuyển" onClick={() => setShipEdit(true)}>
                  Sửa
                </Button>
              )}
            </Flex>
          </InfoRow>
        )}
      </Flex>
      {shipment && (
        <ShipModal
          key={shipKey}
          open={shipEdit}
          order={order}
          orders={api.orders}
          carriers={settings.carriers}
          onClose={() => setShipEdit(false)}
          onConfirm={(next) => {
            api.updateShipment(order.id, next);
            setShipEdit(false);
            afterSave(() => message.success("Đã lưu vận chuyển"));
          }}
        />
      )}
    </FormSection>
  );
}
