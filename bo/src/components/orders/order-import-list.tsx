import { Flex, Grid, Table, Tag, Typography } from "antd";
import type { ReactNode } from "react";
import { formatMoney } from "@/lib/format";
import type { ImportOrder } from "@/lib/orders/import";
import type { ImportResult } from "@/lib/orders/import-run";
import { statusMeta } from "@/lib/orders/labels";
import type { OrderStatus } from "@/lib/orders/types";

// Nhập Excel: danh sách xem trước và kết quả từng đơn — bảng trên máy tính, thẻ trên điện thoại
const total = (o: ImportOrder) => o.lines.reduce((s, l) => s + l.price * l.quantity, 0) + o.shippingFee;

function Notes({ errors = [], warnings = [] }: { errors?: string[]; warnings?: string[] }) {
  if (!errors.length && !warnings.length) return null;
  return (
    <Flex vertical gap={2}>
      {errors.map((e) => (
        <Typography.Text key={e} type="danger" style={{ fontSize: 13 }}>
          {e}
        </Typography.Text>
      ))}
      {warnings.map((w) => (
        <Typography.Text key={w} type="warning" style={{ fontSize: 13 }}>
          {w}
        </Typography.Text>
      ))}
    </Flex>
  );
}

const Action = ({ o }: { o: ImportOrder }) =>
  o.errors.length ? <Tag color="red">Lỗi — bỏ qua</Tag> : o.existing ? <Tag color="blue">Cập nhật {o.existing.code}</Tag> : <Tag color="green">Tạo mới</Tag>;
const Status = ({ s }: { s?: OrderStatus }) => (s ? <Tag color={statusMeta[s].color}>{statusMeta[s].label}</Tag> : "—");
const products = (o: ImportOrder) => o.lines.map((l) => `${l.quantity} × ${l.name}`).join(", ") || "—";

// Điện thoại: mỗi đơn một thẻ, không cuộn ngang
function Cards({ children }: { children: ReactNode }) {
  return (
    <Flex vertical gap={8} style={{ maxHeight: 420, overflowY: "auto" }}>
      {children}
    </Flex>
  );
}
const card = { padding: 12, border: "1px solid #f0f0f0", borderRadius: 8 };
const useCards = () => Grid.useBreakpoint().md === false;

export function ImportPreview({ list }: { list: ImportOrder[] }) {
  if (useCards())
    return (
      <Cards>
        {list.map((o) => (
          <Flex key={o.row} vertical gap={4} style={card}>
            <Flex justify="space-between" gap={8} wrap>
              <Typography.Text type="secondary">Dòng {o.row}</Typography.Text>
              <Action o={o} />
            </Flex>
            <Typography.Text strong>{o.name ?? o.existing?.customer.name ?? "—"}</Typography.Text>
            <Typography.Text type="secondary">{o.phone ?? o.existing?.customer.phone}</Typography.Text>
            <span>{products(o)}</span>
            <Flex justify="space-between" gap={8} wrap>
              <Typography.Text strong>{o.lines.length ? formatMoney(total(o)) : "—"}</Typography.Text>
              <Status s={o.target} />
            </Flex>
            <Notes errors={o.errors} warnings={o.warnings} />
          </Flex>
        ))}
      </Cards>
    );
  return (
    <Table<ImportOrder>
      size="small"
      rowKey="row"
      pagination={false}
      scroll={{ x: 860, y: 420 }}
      dataSource={list}
      columns={[
        { title: "Dòng", dataIndex: "row", width: 56 },
        {
          title: "Làm gì",
          width: 130,
          render: (_, o) => <Action o={o} />,
        },
        {
          title: "Khách",
          width: 170,
          render: (_, o) => (
            <Flex vertical>
              <span>{o.name ?? o.existing?.customer.name ?? "—"}</span>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {o.phone ?? o.existing?.customer.phone}
              </Typography.Text>
            </Flex>
          ),
        },
        { title: "Sản phẩm", width: 200, render: (_, o) => products(o) },
        { title: "Tổng", width: 110, align: "right", render: (_, o) => (o.lines.length ? formatMoney(total(o)) : "—") },
        { title: "Tới trạng thái", width: 130, render: (_, o) => <Status s={o.target} /> },
        { title: "Ghi chú", render: (_, o) => <Notes errors={o.errors} warnings={o.warnings} /> },
      ]}
    />
  );
}

const DONE: Record<ImportResult["action"], string> = { create: "Đã tạo", update: "Đã cập nhật", none: "Không đổi" };

const Done = ({ r }: { r: ImportResult }) => (r.ok ? <Tag color={r.action === "none" ? "default" : "green"}>{DONE[r.action]}</Tag> : <Tag color="red">Lỗi</Tag>);
const Message = ({ r }: { r: ImportResult }) => r.message && <Notes {...(r.ok ? { warnings: [r.message] } : { errors: [r.message] })} />;

export function ImportResults({ list }: { list: ImportResult[] }) {
  if (useCards())
    return (
      <Cards>
        {list.map((r) => (
          <Flex key={r.row} vertical gap={4} style={card}>
            <Flex justify="space-between" gap={8} wrap>
              <Typography.Text strong>{r.code ?? `Dòng ${r.row}`}</Typography.Text>
              <Done r={r} />
            </Flex>
            {r.status && (
              <span>
                <Status s={r.status} />
              </span>
            )}
            <Message r={r} />
          </Flex>
        ))}
      </Cards>
    );
  return (
    <Table<ImportResult>
      size="small"
      rowKey="row"
      pagination={false}
      scroll={{ x: 620, y: 420 }}
      dataSource={list}
      columns={[
        { title: "Dòng", dataIndex: "row", width: 56 },
        { title: "Mã đơn", dataIndex: "code", width: 130, render: (c?: string) => c ?? "—" },
        { title: "Kết quả", width: 120, render: (_, r) => <Done r={r} /> },
        { title: "Trạng thái", width: 130, render: (_, r) => <Status s={r.status} /> },
        { title: "Ghi chú", render: (_, r) => <Message r={r} /> },
      ]}
    />
  );
}
