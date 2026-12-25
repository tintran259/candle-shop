import { EnvironmentOutlined } from "@ant-design/icons";
import { Flex, Grid, Table, Tag, Typography, type TablePaginationConfig, type TableProps } from "antd";
import { memo, type ReactNode } from "react";
import dayjs from "dayjs";
import { useCompactTable } from "@/components/compact-columns";
import { RowStep } from "@/components/orders/bulk-steps";
import { ItemStack, PaymentTag, ReadyDate, StatusTag, WholesaleTag } from "@/components/orders/order-view";
import { useQuickSteps } from "@/hooks/use-quick-steps";
import { formatMoney } from "@/lib/format";
import { deadline, planLabel, itemCount, providerLabels } from "@/lib/orders/labels";
import { itemsText } from "@/lib/orders/shipping";
import type { Order } from "@/lib/orders/types";

type Props = { items: Order[]; onOpen: (id: string) => void; pagination: TablePaginationConfig; selected: string[]; onSelect: (ids: string[]) => void };

// Mã đơn kèm nhãn Gửi bù / Đơn thử / Khiếu nại
function CodeCell({ order: o, onOpen }: { order: Order; onOpen: (id: string) => void }) {
  return (
    <Flex gap={6} align="center" wrap>
      <Typography.Link strong className="tabular" onClick={() => onOpen(o.id)}>
        {o.code}
      </Typography.Link>
      {o.replacementFor && (
        <Tag color="purple" style={{ marginInlineEnd: 0 }}>
          Gửi bù
        </Tag>
      )}
      <WholesaleTag order={o} />
      {o.isTest && <Tag style={{ marginInlineEnd: 0 }}>Đơn thử</Tag>}
      {!!o.complaints?.length && (
        <Tag color="volcano" style={{ marginInlineEnd: 0 }}>
          Khiếu nại
        </Tag>
      )}
    </Flex>
  );
}

// Điện thoại, máy tính bảng: mỗi đơn một thẻ gọn — mã + tổng tiền, khách, sản phẩm, địa chỉ giao, trạng thái + thanh toán + hạn làm (styles/orders-list.css)
const compactColumns = (onOpen: (id: string) => void, step: (o: Order) => ReactNode): TableProps<Order>["columns"] => [
  {
    title: "Đơn hàng",
    key: "compact",
    render: (_, o) => {
      const due = deadline(o);
      return (
        <Flex vertical gap={6} className="order-card">
          <Flex justify="space-between" align="flex-start" gap={8}>
            <CodeCell order={o} onOpen={onOpen} />
            <Typography.Text strong className="tabular" style={{ whiteSpace: "nowrap" }}>
              {formatMoney(o.total)}
            </Typography.Text>
          </Flex>
          <Typography.Text ellipsis>
            {o.customer.name}
            <Typography.Text type="secondary" className="tabular" style={{ fontSize: 13 }}>
              {" "}
              · {o.customer.phone}
            </Typography.Text>
          </Typography.Text>
          <Flex align="center" gap={8}>
            <ItemStack order={o} size={28} />
            <Typography.Paragraph ellipsis={{ rows: 2 }} style={{ margin: 0, fontSize: 13, flex: 1, minWidth: 0 }}>
              {itemsText(o)}
            </Typography.Paragraph>
          </Flex>
          {o.shippingAddress && (
            <Flex gap={6} align="flex-start">
              <EnvironmentOutlined aria-label="Địa chỉ giao" style={{ color: "#6b6b6b", marginTop: 3, fontSize: 13 }} />
              <Typography.Text type="secondary" ellipsis style={{ fontSize: 13, flex: 1, minWidth: 0 }}>
                {o.shippingAddress}
              </Typography.Text>
            </Flex>
          )}
          <Flex gap={6} wrap align="center">
            <StatusTag status={o.status} order={o} />
            <PaymentTag order={o} />
            <Typography.Text className="tabular" style={{ fontSize: 12, marginInlineStart: "auto", whiteSpace: "nowrap" }}>
              Xong {dayjs(o.readyDate).format("DD/MM")}
              {due && (
                <Typography.Text type={due.tone} strong={due.tone !== "secondary"} style={{ fontSize: 12 }}>
                  {" "}
                  · {due.label}
                </Typography.Text>
              )}
            </Typography.Text>
          </Flex>
          {step(o)}
        </Flex>
      );
    },
  },
];

// Bảng đơn hàng — bấm cả dòng để mở chi tiết, ô chọn ở đầu dòng để in / chuyển bước nhiều đơn (tới 1024px: mỗi đơn một thẻ; điện thoại bỏ ô chọn)
function OrderTableView({ items, onOpen, pagination, selected, onSelect }: Props) {
  const screens = Grid.useBreakpoint();
  const compact = useCompactTable();
  const phone = screens.sm === false;
  const { labels, run } = useQuickSteps(items);
  const step = (o: Order) => (labels.has(o.id) ? <RowStep order={o} label={labels.get(o.id)} run={run} /> : null);
  const columns: TableProps<Order>["columns"] = [
    {
      title: "Mã đơn",
      key: "code",
      render: (_, o) => (
        <Flex vertical>
          <CodeCell order={o} onOpen={onOpen} />
          <Typography.Text type="secondary" className="tabular" style={{ fontSize: 12 }}>
            {dayjs(o.createdAt).format("HH:mm DD/MM")}
          </Typography.Text>
          {/* Hẹp hơn 1600px: ngày làm xong nằm dưới mã đơn, nhường chỗ cho Trạng thái, Tổng tiền */}
          {!screens.xxl && (
            <Flex gap={4} align="baseline">
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                Xong
              </Typography.Text>
              <ReadyDate order={o} />
            </Flex>
          )}
        </Flex>
      ),
    },
    {
      title: "Khách hàng",
      key: "customer",
      render: (_, o) => (
        <Flex vertical style={{ minWidth: 150 }}>
          <Typography.Text>{o.customer.name}</Typography.Text>
          <Typography.Text type="secondary" className="tabular" style={{ fontSize: 12 }}>
            {o.customer.phone}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: "Sản phẩm",
      key: "items",
      responsive: ["md"],
      render: (_, o) => (
        <Flex align="center" gap={8}>
          {screens.xxl && <ItemStack order={o} />}
          <Flex vertical>
            <Typography.Text style={{ fontSize: 13, whiteSpace: "nowrap" }}>{itemCount(o)} sản phẩm</Typography.Text>
            {o.items.some((i) => i.custom) && (
              <Tag color="orange" style={{ marginInlineEnd: 0, width: "fit-content", fontSize: 11, lineHeight: "18px" }}>
                Có nến theo yêu cầu
              </Tag>
            )}
          </Flex>
        </Flex>
      ),
    },
    { title: "Làm xong", key: "ready", responsive: ["xxl"], render: (_, o) => <ReadyDate order={o} /> },
    {
      title: "Thanh toán",
      key: "payment",
      // Hẹp hơn 1600px: nhãn thanh toán nằm trong cột Trạng thái để Trạng thái, Tổng tiền không bị đẩy khuất
      responsive: ["xxl"],
      render: (_, o) => (
        <Flex vertical gap={2} align="flex-start">
          <PaymentTag order={o} />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {providerLabels[o.paymentMethod]} · {planLabel(o)}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: "Trạng thái",
      key: "status",
      render: (_, o) => (
        <Flex vertical gap={2} align="flex-start">
          <StatusTag status={o.status} order={o} />
          {!screens.xxl && <PaymentTag order={o} />}
          {o.shipment && o.status !== "cancelled" && (
            <Typography.Text type="secondary" className="tabular" style={{ fontSize: 12, whiteSpace: "nowrap" }}>
              {o.shipment.trackingCode ? `${o.shipment.carrier} · ${o.shipment.trackingCode}` : o.shipment.carrier}
            </Typography.Text>
          )}
          {step(o)}
        </Flex>
      ),
    },
    {
      title: "Tổng tiền",
      dataIndex: "total",
      align: "right",
      fixed: "right",
      render: (v: number) => (
        <Typography.Text strong className="tabular" style={{ whiteSpace: "nowrap" }}>
          {formatMoney(v)}
        </Typography.Text>
      ),
    },
  ];

  return (
    <Table
      rowKey="id"
      columns={compact ? compactColumns(onOpen, step) : columns}
      showHeader={!compact}
      // Điện thoại: bề ngang cố định theo màn hình — tên / sản phẩm / địa chỉ dài rút gọn "…" thay vì kéo giãn thẻ ra ngoài
      tableLayout={compact ? "fixed" : undefined}
      dataSource={items}
      pagination={pagination}
      scroll={compact ? undefined : { x: "max-content" }}
      rowSelection={
        phone
          ? undefined
          : {
              selectedRowKeys: selected,
              onChange: (keys) => onSelect(keys as string[]),
              preserveSelectedRowKeys: true,
              columnWidth: 40,
              getCheckboxProps: (o) => ({ "aria-label": `Chọn đơn ${o.code}` }),
            }
      }
      onRow={(o) => ({
        // Bấm ô chọn thì không mở đơn
        onClick: (e) => !(e.target as HTMLElement).closest(".ant-table-selection-column") && onOpen(o.id),
        style: { cursor: "pointer", opacity: o.status === "cancelled" ? 0.6 : 1 },
      })}
    />
  );
}

// memo: mở/đóng drawer chỉ đổi ?order= / ?edit= trên URL — bảng giữ nguyên, không render lại
export const OrderTable = memo(OrderTableView);
