import { GoogleOutlined } from "@ant-design/icons";
import { Button, Flex, Typography, type ButtonProps } from "antd";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ItemStack } from "@/components/orders/order-view";
import { directionsTo } from "@/lib/delivery/links";
import { formatDistance, formatDuration } from "@/lib/delivery/distance";
import type { TripStop } from "@/lib/delivery/types";
import { itemsText } from "@/lib/orders/shipping";
import type { Order } from "@/lib/orders/types";

// Mở app Google Maps chỉ đường (xe máy) tới địa chỉ của đơn
export function MapsButton({ address, ...rest }: { address: string } & Omit<ButtonProps, "href">) {
  return (
    <Button icon={<GoogleOutlined />} href={directionsTo(address)} target="_blank" rel="noreferrer" {...rest}>
      Google Maps
    </Button>
  );
}

// Các điểm giao theo thứ tự: số thứ tự (vòng tròn), chặng từ điểm trước (quãng đường · thời gian), thông tin đơn; extra = nút thao tác từng điểm; đơn đã xong mờ đi
export function StopList({
  stops,
  orders,
  startLabel,
  back,
  extra,
}: {
  stops: TripStop[];
  orders: Map<string, Order>;
  startLabel: string;
  back?: { distance?: number; duration?: number };
  extra?: (o: Order, i: number) => ReactNode;
}) {
  const leg = (s: { distance?: number; duration?: number }) => (s.distance !== undefined ? `${formatDistance(s.distance)}${s.duration !== undefined ? ` · ${formatDuration(s.duration)}` : ""}` : "");
  return (
    <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 0 }} aria-label="Thứ tự giao">
      <li style={{ display: "flex", gap: 12, alignItems: "center", paddingBottom: 8 }}>
        <span aria-hidden style={{ width: 28, height: 28, borderRadius: 8, background: "#1f1f1f", color: "#fff", font: "600 12px/28px system-ui", textAlign: "center", flex: "none" }}>
          Đi
        </span>
        <Typography.Text strong>{startLabel}</Typography.Text>
      </li>
      {stops.map((s, i) => {
        const o = orders.get(s.orderId);
        // Đơn đã xong (Hoàn tất / hoàn về / hủy) mờ đi — mắt dồn vào các đơn còn phải giao
        const finished = !o || ["completed", "returning", "returned", "cancelled"].includes(o.status);
        return (
          <li
            key={s.orderId}
            style={{ display: "flex", gap: 12, borderLeft: "2px dashed #d9b99b", marginLeft: 13, paddingLeft: 22, paddingBottom: 20, position: "relative", opacity: finished ? 0.55 : 1 }}
          >
            <span
              aria-hidden
              style={{
                position: "absolute",
                left: -15,
                top: 18,
                width: 28,
                height: 28,
                borderRadius: "50%",
                background: "#b5541c",
                color: "#fff",
                font: "600 13px/28px system-ui",
                textAlign: "center",
              }}
            >
              {i + 1}
            </span>
            <Flex vertical gap={2} style={{ minWidth: 0, flex: 1 }}>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {leg(s)}
              </Typography.Text>
              {o ? (
                <>
                  <Typography.Text strong>
                    <Link to={`?order=${o.id}`} className="tabular">
                      {o.code}
                    </Link>{" "}
                    · {o.customer.name}
                  </Typography.Text>
                  <Flex gap={8} align="center">
                    <ItemStack order={o} size={32} />
                    <Typography.Text style={{ fontSize: 13, minWidth: 0 }}>{itemsText(o)}</Typography.Text>
                  </Flex>
                  <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                    {o.shippingAddress}
                  </Typography.Text>
                  {extra?.(o, i)}
                </>
              ) : (
                <Typography.Text type="secondary">Đơn không còn</Typography.Text>
              )}
            </Flex>
          </li>
        );
      })}
      {back && (
        <li style={{ display: "flex", gap: 12, alignItems: "center", marginLeft: 13, paddingLeft: 22, borderLeft: "2px dashed #d9b99b", paddingBottom: 4 }}>
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            Quay về điểm xuất phát{leg(back) ? ` · ${leg(back)}` : ""}
          </Typography.Text>
        </li>
      )}
    </ol>
  );
}
