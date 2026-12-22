import { Avatar, Button, Flex, Grid, Popconfirm, Table, Tag, Typography, type TablePaginationConfig, type TableProps } from "antd";
import dayjs from "dayjs";
import { memo } from "react";
import { Link } from "react-router";
import { statusMeta } from "@/lib/cancelled/labels";
import type { CancelledProduct } from "@/lib/cancelled/types";
import { formatMoney } from "@/lib/format";
import { brand } from "@/theme";
import { imageUrl } from "@/lib/craft/image";

type Props = {
  items: CancelledProduct[];
  onOpen: (id: string) => void;
  onCreate: (id: string) => void;
  onDiscard: (item: CancelledProduct) => void;
  pagination: TablePaginationConfig;
};

// Đủ 2 nút xử lý quan trọng hơn cột phụ: màn hẹp ẩn bớt cột (vẫn xem được trong drawer), không để bảng cuộn ngang
function CancelledTableView({ items, onOpen, onCreate, onDiscard, pagination }: Props) {
  const phone = Grid.useBreakpoint().sm === false;
  const product = (c: CancelledProduct) => (
    <Flex align="center" gap={12} style={phone ? { minWidth: 0 } : { minWidth: 150, maxWidth: 240 }}>
      <Avatar shape="square" size={48} src={imageUrl(c.images[0], 48)} alt="" style={{ borderRadius: 12, flexShrink: 0, background: brand.emberLight }} />
      <Flex vertical gap={4} align="flex-start" style={{ minWidth: 0 }}>
        <Typography.Link strong onClick={() => onOpen(c.id)} style={{ color: "inherit" }}>
          {c.name}
        </Typography.Link>
        {c.custom && (
          <Typography.Text type="secondary" ellipsis={{ tooltip: c.custom }} style={{ fontSize: 12, maxWidth: "100%" }}>
            {c.custom}
          </Typography.Text>
        )}
        {c.personalized && (
          <Tag color="orange" style={{ marginInlineEnd: 0 }}>
            Có chữ riêng
          </Tag>
        )}
      </Flex>
    </Flex>
  );
  const columns: TableProps<CancelledProduct>["columns"] = [
    {
      title: "Sản phẩm",
      key: "product",
      render: (_, c) => product(c),
    },
    {
      title: "Đơn gốc",
      key: "order",
      responsive: ["xl"],
      render: (_, c) => (
        <Flex vertical gap={2}>
          <Link to={`/orders?order=${c.orderId}`} className="tabular">
            {c.orderCode}
          </Link>
          <Typography.Text type="secondary" style={{ fontSize: 12, whiteSpace: "nowrap" }}>
            {c.customerName}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: "Ngày hủy",
      key: "cancelledAt",
      responsive: ["xxl"],
      render: (_, c) => (
        <Flex vertical gap={2} style={{ maxWidth: 160 }}>
          <Typography.Text className="tabular" style={{ fontSize: 13 }}>
            {dayjs(c.cancelledAt).format("DD/MM/YYYY")}
          </Typography.Text>
          <Typography.Text type="secondary" ellipsis={{ tooltip: c.cancelReason }} style={{ fontSize: 12 }}>
            {c.cancelReason}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: "SL",
      dataIndex: "quantity",
      align: "right",
      responsive: ["sm"],
      render: (v: number) => <span className="tabular">{v}</span>,
    },
    {
      title: "Giá gốc",
      key: "price",
      align: "right",
      responsive: ["xl"],
      render: (_, c) => (
        <span className="tabular" style={{ whiteSpace: "nowrap" }}>
          {formatMoney(c.price)}
        </span>
      ),
    },
    {
      title: "Trạng thái",
      key: "status",
      render: (_, c) => (
        <Tag color={statusMeta[c.status].color} style={{ marginInlineEnd: 0, whiteSpace: "nowrap" }}>
          {statusMeta[c.status].label}
        </Tag>
      ),
    },
    {
      title: "Xử lý",
      key: "actions",
      responsive: ["lg"],
      render: (_, c) =>
        c.status === "pending" ? (
          <Flex gap={8} wrap={false}>
            <Button size="small" type="primary" onClick={() => onCreate(c.id)}>
              Tạo sản phẩm trưng bày
            </Button>
            <Popconfirm
              title={c.quantity > 1 ? `Bỏ ${c.quantity} cây “${c.name}”?` : `Bỏ “${c.name}”?`}
              description="Không thể hoàn tác."
              okText="Bỏ"
              okButtonProps={{ danger: true }}
              cancelText="Hủy"
              onConfirm={() => onDiscard(c)}
            >
              <Button size="small" danger>
                Bỏ
              </Button>
            </Popconfirm>
          </Flex>
        ) : c.status === "converted" && c.displayProductId ? (
          <Link to={`/products?edit=${c.displayProductId}`} style={{ whiteSpace: "nowrap" }}>
            Xem sản phẩm
          </Link>
        ) : null,
    },
  ];

  // Điện thoại: một nến một thẻ — sản phẩm ở trên, dưới là đơn gốc · số lượng · trạng thái; bấm tên mở drawer (có nút Tạo / Bỏ)
  const cards: TableProps<CancelledProduct>["columns"] = [
    {
      key: "card",
      render: (_, c) => (
        <Flex vertical gap={8} style={{ minWidth: 0 }}>
          {product(c)}
          <Flex gap={8} align="center" wrap>
            <Typography.Text type="secondary" className="tabular" style={{ fontSize: 12 }}>
              {c.orderCode} · ×{c.quantity}
            </Typography.Text>
            <Tag color={statusMeta[c.status].color} style={{ marginInlineEnd: 0, marginInlineStart: "auto", whiteSpace: "nowrap" }}>
              {statusMeta[c.status].label}
            </Tag>
          </Flex>
        </Flex>
      ),
    },
  ];

  return (
    <Table
      rowKey="id"
      size="middle"
      columns={phone ? cards : columns}
      showHeader={!phone}
      tableLayout={phone ? "fixed" : undefined}
      dataSource={items}
      pagination={pagination}
      scroll={phone ? undefined : { x: "max-content" }}
      onRow={phone ? (c) => ({ onClick: () => onOpen(c.id), style: { cursor: "pointer" } }) : undefined}
    />
  );
}

export const CancelledTable = memo(CancelledTableView);
