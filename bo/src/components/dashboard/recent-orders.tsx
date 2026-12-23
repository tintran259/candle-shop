import { Card, Flex, Grid, Table, Typography, type TableProps } from "antd";
import dayjs from "dayjs";
import { Link, useNavigate } from "react-router";
import { MoreLink } from "@/components/more-link";
import { ReadyDate, StatusTag } from "@/components/orders/order-view";
import { useOrderList } from "@/hooks/orders-store";
import { formatMoney } from "@/lib/format";
import { itemCount } from "@/lib/orders/labels";
import type { Order } from "@/lib/orders/types";
import { compactColumns, useCompactTable } from "@/components/compact-columns";

const columns: TableProps<Order>["columns"] = [
  {
    title: "Mã đơn",
    dataIndex: "code",
    render: (v: string, o) => (
      <Flex vertical>
        <Link to={`/orders?order=${o.id}`} className="tabular" style={{ fontWeight: 600 }} onClick={(e) => e.stopPropagation()}>
          {v}
        </Link>
        <Typography.Text type="secondary" className="tabular" style={{ fontSize: 12 }}>
          {dayjs(o.createdAt).format("HH:mm DD/MM")}
        </Typography.Text>
      </Flex>
    ),
  },
  {
    title: "Khách hàng",
    key: "customer",
    render: (_, o) => (
      <Flex vertical>
        <Typography.Text>{o.customer.name}</Typography.Text>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {itemCount(o)} sản phẩm
        </Typography.Text>
      </Flex>
    ),
  },
  { title: "Làm xong", key: "ready", responsive: ["sm"], render: (_, o) => <ReadyDate order={o} /> },
  { title: "Trạng thái", key: "status", render: (_, o) => <StatusTag status={o.status} order={o} /> },
  {
    title: "Tổng",
    dataIndex: "total",
    align: "right",
    render: (v: number) => (
      <Typography.Text strong className="tabular" style={{ whiteSpace: "nowrap" }}>
        {formatMoney(v)}
      </Typography.Text>
    ),
  },
];

// 7 đơn mới nhất — bấm một dòng để mở luôn chi tiết đơn đó ở trang Đơn hàng
export function RecentOrders() {
  // BE trả sẵn 7 đơn mới nhất
  const { orders: latest } = useOrderList({ limit: "7" }, (all) => [...all].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 7));
  const navigate = useNavigate();
  const compact = useCompactTable();
  const phone = Grid.useBreakpoint().sm === false;

  // Điện thoại: 5 đơn, mỗi đơn hai dòng (mã + tổng / khách + trạng thái), bấm cả dòng
  if (phone)
    return (
      <Card title="Đơn hàng gần đây" extra={<MoreLink to="/orders">Tất cả</MoreLink>} styles={{ body: { padding: "4px 12px" } }}>
        {latest.slice(0, 5).map((o) => (
          <Link key={o.id} to={`/orders?order=${o.id}`} className="recent-order">
            <Typography.Text strong className="tabular" style={{ color: "inherit" }}>
              {o.code}
            </Typography.Text>
            <Typography.Text strong className="tabular" style={{ whiteSpace: "nowrap" }}>
              {formatMoney(o.total)}
            </Typography.Text>
            <span className="recent-order-name">
              {o.customer.name} · {dayjs(o.createdAt).format("HH:mm DD/MM")}
            </span>
            <StatusTag status={o.status} order={o} />
          </Link>
        ))}
      </Card>
    );

  return (
    <Card title="Đơn hàng gần đây" extra={<MoreLink to="/orders">Tất cả đơn</MoreLink>} styles={{ body: { padding: "0 12px 12px" } }}>
      <Table
        rowKey="id"
        // Điện thoại: khách và trạng thái dưới mã đơn, tổng tiền bên phải
        columns={compact ? compactColumns(columns, "code", ["customer", "status"], ["total"]) : columns}
        dataSource={latest}
        pagination={false}
        scroll={compact ? undefined : { x: "max-content" }}
        onRow={(o) => ({ onClick: () => navigate(`/orders?order=${o.id}`), style: { cursor: "pointer" } })}
      />
    </Card>
  );
}
