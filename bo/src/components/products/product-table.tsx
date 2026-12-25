import { CopyOutlined, EditOutlined, EyeInvisibleOutlined, EyeOutlined, StarFilled, StarOutlined } from "@ant-design/icons";
import { Button, Flex, Switch, Table, Tag, Typography, type TablePaginationConfig, type TableProps } from "antd";
import { Tooltip } from "@/components/tooltip";
import { memo, useState } from "react";
import { CategoryTag } from "@/components/products/category-tag";
import { ConceptTags } from "@/components/products/concept-select";
import { PriceFlag, PriceText, ProductBadges, ProductThumb, RatingText, RecipeTag } from "@/components/products/product-view";
import { ProductRemove } from "@/components/products/product-remove";
import { useSaving } from "@/hooks/use-saving";
import type { ProductsApi } from "@/hooks/use-products";
import type { ProductReview } from "@/lib/products/pricing";
import { formatNumber } from "@/lib/format";
import type { Product } from "@/lib/products/types";
import { brand } from "@/theme";

// review: sản phẩm cần xem lại giá (thấp hơn vốn / lãi dưới mức)
type Props = { items: Product[]; api: ProductsApi; onEdit: (id: string) => void; onCopy: (id: string) => void; pagination: TablePaginationConfig; review: ReadonlyMap<string, ProductReview> };

// Bảng sản phẩm: chọn nhiều để ẩn/hiện/xóa hàng loạt; bật/tắt bán và nổi bật ngay trên dòng
function ProductTableView({ items, api, onEdit, onCopy, pagination, review }: Props) {
  const { saving, run } = useSaving();
  const [selected, setSelected] = useState<string[]>([]);
  // Bỏ các id không còn trong danh sách đang lọc
  const picked = selected.filter((id) => items.some((p) => p.id === id));

  const columns: TableProps<Product>["columns"] = [
    {
      title: "Sản phẩm",
      key: "product",
      render: (_, p) => (
        <Flex align="center" gap={12} style={{ minWidth: 240 }}>
          <ProductThumb product={p} />
          <Flex vertical gap={4} style={{ minWidth: 0 }}>
            <Typography.Link strong onClick={() => onEdit(p.id)} style={{ color: "inherit" }}>
              {p.name}
            </Typography.Link>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              /{p.slug}
            </Typography.Text>
            <ProductBadges product={{ ...p, isFeatured: false }} />
            <RecipeTag product={p} />
            {!!p.readyStock && (
              <Tag color="green" style={{ alignSelf: "flex-start" }}>
                Có sẵn {formatNumber(p.readyStock)} cây
              </Tag>
            )}
          </Flex>
        </Flex>
      ),
    },
    {
      title: "Phân loại",
      key: "type",
      responsive: ["md"],
      render: (_, p) => (
        <Flex vertical gap={4} align="flex-start">
          <CategoryTag id={p.categoryId} />
          <ConceptTags ids={p.conceptIds} active={p.status === "active"} />
          {p.dimensions && (
            <Typography.Text type="secondary" style={{ fontSize: 12, whiteSpace: "nowrap" }}>
              {p.dimensions}
            </Typography.Text>
          )}
          {p.scent && (
            <Typography.Text type="secondary" ellipsis={{ tooltip: p.scent }} style={{ fontSize: 12, maxWidth: 200 }}>
              {p.scent}
            </Typography.Text>
          )}
        </Flex>
      ),
    },
    {
      title: "Giá",
      key: "price",
      render: (_, p) => (
        <Flex vertical align="flex-start">
          <PriceText product={p} />
          <PriceFlag check={review.get(p.id)} />
        </Flex>
      ),
    },
    { title: "Đánh giá", key: "rating", responsive: ["xl"], render: (_, p) => <RatingText product={p} /> },
    {
      title: <Tooltip title="Số cây trên các đơn chưa hủy, gồm cả đơn chưa làm xong">Đã đặt</Tooltip>,
      dataIndex: "sold",
      align: "right",
      responsive: ["xl"],
      render: (v: number) => <span className="tabular">{formatNumber(v)}</span>,
    },
    {
      title: "Nổi bật",
      dataIndex: "isFeatured",
      align: "center",
      render: (v: boolean, p) => (
        <Tooltip title={v ? "Bỏ nổi bật" : "Đặt nổi bật"}>
          <Button
            type="text"
            aria-pressed={v}
            aria-label={`${v ? "Bỏ nổi bật" : "Đặt nổi bật"}: ${p.name}`}
            icon={v ? <StarFilled style={{ color: "#faad14" }} /> : <StarOutlined />}
            onClick={() => api.patch([p.id], { isFeatured: !v })}
          />
        </Tooltip>
      ),
    },
    {
      title: "Đang bán",
      dataIndex: "status",
      align: "center",
      render: (s: Product["status"], p) => (
        <Switch size="small" checked={s === "active"} onChange={(on) => api.patch([p.id], { status: on ? "active" : "hidden" })} aria-label={`Đang bán: ${p.name}`} />
      ),
    },
    {
      key: "actions",
      width: 88,
      render: (_, p) => (
        <Flex gap={0}>
          <Tooltip title="Nhân bản">
            <Button type="text" icon={<CopyOutlined />} aria-label={`Nhân bản ${p.name}`} onClick={() => onCopy(p.id)} />
          </Tooltip>
          <Button type="text" icon={<EditOutlined />} aria-label={`Sửa ${p.name}`} onClick={() => onEdit(p.id)} />
        </Flex>
      ),
    },
  ];

  return (
    <>
      {picked.length > 0 && (
        <Flex align="center" gap={8} wrap role="region" aria-label="Thao tác hàng loạt" style={{ padding: "10px 16px", margin: "0 0 8px", borderRadius: 12, background: brand.emberLight }}>
          <Typography.Text strong>Đã chọn {picked.length} sản phẩm</Typography.Text>
          <Button size="small" icon={<EyeOutlined />} onClick={() => api.patch(picked, { status: "active" })} style={{ marginLeft: "auto" }}>
            Hiện
          </Button>
          <Button size="small" icon={<EyeInvisibleOutlined />} onClick={() => api.patch(picked, { status: "hidden" })}>
            Ẩn
          </Button>
          <ProductRemove
            ids={picked}
            title={`Xóa ${picked.length} sản phẩm?`}
            button={{ size: "small", loading: saving }}
            onConfirm={async () => {
              if (await run(() => api.remove(picked), `Đã xóa ${picked.length} sản phẩm`)) setSelected([]);
            }}
          />
          <Button size="small" type="text" onClick={() => setSelected([])}>
            Bỏ chọn
          </Button>
        </Flex>
      )}
      <Table
        rowKey="id"
        columns={columns}
        dataSource={items}
        rowSelection={{ selectedRowKeys: picked, onChange: (keys) => setSelected(keys as string[]) }}
        pagination={pagination}
        scroll={{ x: "max-content" }}
        onRow={(p) => ({ style: { opacity: p.status === "hidden" ? 0.7 : 1 } })}
      />
    </>
  );
}

// memo: mở/đóng drawer chỉ đổi ?order= / ?edit= trên URL — bảng giữ nguyên, không render lại
export const ProductTable = memo(ProductTableView);
