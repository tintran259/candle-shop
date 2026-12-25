import type { ReactNode } from "react";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { Button, Flex, Grid, Popconfirm, Switch, Table, Tag, Typography, type TableProps } from "antd";
import { Tooltip } from "@/components/tooltip";
import type { HTMLAttributes } from "react";
import { Link } from "react-router";
import { DragHandle, SortableHandle, SortableList } from "@/components/sortable";
import type { TaxonomyApi } from "@/hooks/use-taxonomy";
import { useSaving } from "@/hooks/use-saving";
import { useSortableItem } from "@/hooks/use-sortable-item";
import type { Taxonomy, TaxonomyKind } from "@/lib/products/taxonomy";
import { rangeText, seasonLabels, seasonOf } from "@/lib/products/concepts";
import { compactColumns } from "@/components/compact-columns";

type Props = { api: TaxonomyApi; kind: TaxonomyKind; count: (id: string) => number; onEdit: (id: string) => void };

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Dòng kéo được: chỉ bắt đầu kéo từ tay nắm để không cản bấm switch, sửa, xóa
function SortableRow(props: HTMLAttributes<HTMLTableRowElement> & { "data-row-key": string }) {
  const { setNodeRef, style, handle } = useSortableItem(props["data-row-key"], props.style);
  return (
    <SortableHandle value={handle}>
      <tr {...props} ref={setNodeRef} style={style} />
    </SortableHandle>
  );
}

// Bảng danh mục / concept: kéo thả thứ tự (thứ tự trong bộ lọc của web), số sản phẩm, hiện trên web, sửa, xóa
export function TaxonomyTable({ api, kind, count, onEdit }: Props) {
  const { run } = useSaving();
  // Danh mục: con xếp ngay dưới cha
  const items = kind.nested ? api.tree : api.items;
  const childCount = (id: string) => (kind.nested ? api.items.filter((c) => c.parentId === id).length : 0);
  // Kéo thả chỉ trong cùng cấp (cha với cha, con với con cùng cha) — thả khác cấp thì bỏ qua
  const move = (id: string, to: string) => (!kind.nested || (api.byId.get(id)?.parentId ?? null) === (api.byId.get(to)?.parentId ?? null) ? api.move(id, to) : true);

  // Cả máy tính bảng: đủ cột thì công tắc, nút sửa / xóa nằm ngoài khung
  const compact = Grid.useBreakpoint().lg === false;
  const products = (c: Taxonomy) => {
    const n = count(c.id);
    return n ? <Link to={kind.productsHref(c.id)}>{n} sản phẩm</Link> : <Typography.Text type="secondary">Chưa có</Typography.Text>;
  };

  const remove = (c: Taxonomy) => run(() => api.remove(c.id), `Đã xóa ${c.name.vi}`);

  const columns: TableProps<Taxonomy>["columns"] = [
    { key: "sort", width: 56, align: "center", render: (_, c) => <DragHandle name={c.name.vi} /> },
    {
      title: capitalize(kind.noun),
      key: "name",
      render: (_, c) => {
        const parent = c.parentId ? api.byId.get(c.parentId) : undefined;
        return (
          // Danh mục con: thụt vào, ghi cha. Điện thoại: số sản phẩm nằm trong khối thụt (cùng lề với tên), dòng phụ chỉ ghi cha cho gọn
          <Flex gap={8} align="flex-start" style={parent ? { paddingInlineStart: compact ? 8 : 20 } : undefined}>
            {parent && (
              <Typography.Text type="secondary" aria-hidden>
                ↳
              </Typography.Text>
            )}
            <Flex vertical gap={4} align="flex-start" style={{ minWidth: 0 }}>
              <Tag color={c.color} style={{ marginInlineEnd: 0 }}>
                {c.name.vi}
              </Tag>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {parent ? `Thuộc ${parent.name.vi}` : ""}
                {parent && !compact ? " · " : ""}
                {parent && compact ? "" : `EN: ${c.name.en}`}
              </Typography.Text>
              {compact && kind.nested && products(c)}
            </Flex>
          </Flex>
        );
      },
    },
    ...(kind.dates
      ? [
          {
            title: "Thời gian bán",
            key: "season",
            render: (_: unknown, c: Taxonomy) => {
              const s = seasonLabels[seasonOf(c)];
              return (
                <Flex vertical gap={4} align="flex-start">
                  <Tag color={s.color} style={{ marginInlineEnd: 0 }}>
                    {s.label}
                  </Tag>
                  {rangeText(c) && (
                    <Typography.Text type="secondary" className="tabular" style={{ fontSize: 12, whiteSpace: "nowrap" }}>
                      {rangeText(c)}
                    </Typography.Text>
                  )}
                </Flex>
              );
            },
          },
        ]
      : []),
    {
      title: "Sản phẩm",
      key: "products",
      align: "right",
      render: (_, c) => products(c),
    },
    {
      // Điện thoại: cột hẹp — tiêu đề ngắn một dòng (dài thì xuống 3 dòng chồng lên nhau)
      title: compact ? <span style={{ whiteSpace: "nowrap" }}>Trên web</span> : "Hiện trên web",
      key: "hidden",
      align: "center",
      render: (_, c) => {
        const parentHidden = !!c.parentId && !!api.byId.get(c.parentId)?.hidden;
        const toggle = <Switch size="small" checked={!c.hidden} onChange={(on) => api.patch(c.id, { hidden: !on })} aria-label={`Hiện trên web: ${c.name.vi}`} />;
        // Cha đang ẩn thì con cũng ẩn trên web
        return parentHidden ? (
          <Tooltip title={`${capitalize(kind.noun)} cha đang ẩn nên ${kind.noun} này cũng không hiện trên web.`}>
            <Flex vertical gap={2} align="center">
              {toggle}
              <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                Ẩn theo cha
              </Typography.Text>
            </Flex>
          </Tooltip>
        ) : (
          toggle
        );
      },
    },
    {
      key: "actions",
      width: 112,
      render: (_, c) => {
        const n = count(c.id);
        const kids = childCount(c.id);
        return (
          // Sửa và Xóa cách nhau để không chạm nhầm trên màn hình cảm ứng
          <Flex gap={16} justify="flex-end">
            <Button type="text" icon={<EditOutlined />} aria-label={`Sửa ${c.name.vi}`} onClick={() => onEdit(c.id)} />
            {kids ? (
              <Tooltip title={`Còn ${kids} ${kind.noun} con. Chuyển ${kind.noun} con sang mục khác hoặc xóa chúng trước.`}>
                <Button type="text" icon={<DeleteOutlined />} disabled aria-label={`Không xóa được ${c.name.vi}`} />
              </Tooltip>
            ) : n && !kind.removeWhenUsed ? (
              // Danh mục còn sản phẩm thì không xóa — tránh sản phẩm mất danh mục; ẩn khỏi web thay vào đó
              <Tooltip title={`Còn ${n} sản phẩm thuộc ${kind.noun} này. Chuyển sang ${kind.noun} khác hoặc tắt "Hiện trên web".`}>
                <Button type="text" icon={<DeleteOutlined />} disabled aria-label={`Không xóa được ${c.name.vi}`} />
              </Tooltip>
            ) : (
              <Popconfirm
                title={`Xóa “${c.name.vi}”?`}
                description={n ? `${n} sản phẩm sẽ rời khỏi ${kind.noun} này (sản phẩm vẫn giữ nguyên).` : undefined}
                okText="Xóa"
                okButtonProps={{ danger: true }}
                cancelText="Hủy"
                onConfirm={() => remove(c)}
              >
                <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Xóa ${c.name.vi}`} />
              </Popconfirm>
            )}
          </Flex>
        );
      },
    },
  ];

  // Điện thoại: tay kéo / công tắc / nút hẹp lại, thời gian bán + số sản phẩm gộp một hàng dưới tên — cột tên rộng hơn, không bị ép chữ
  const compactCols = (cols: TableProps<Taxonomy>["columns"]) =>
    compactColumns(cols, "name", [], ["sort", "hidden", "actions"])!.map((c) => {
      if (c.key === "sort") return { ...c, width: 32 };
      if (c.key === "hidden") return { ...c, width: 60, title: "Web" };
      if (c.key === "actions") return { ...c, width: 96 };
      const head = cols!.find((x) => x.key === "name")!;
      const season = cols!.find((x) => x.key === "season");
      return {
        ...c,
        render: (_: unknown, t: Taxonomy, i: number) => (
          <Flex vertical gap={6} style={{ minWidth: 0 }}>
            {"render" in head && (head.render?.(undefined, t, i) as ReactNode)}
            {(season || !kind.nested) && (
              <Flex gap={8} wrap align="center">
                {season && "render" in season && (season.render?.(undefined, t, i) as ReactNode)}
                {!kind.nested && products(t)}
              </Flex>
            )}
          </Flex>
        ),
      };
    });

  return (
    <SortableList ids={items.map((c) => c.id)} name={(id) => api.byId.get(id)?.name.vi ?? ""} onMove={move}>
      <Table
        rowKey="id"
        columns={compact ? compactCols(columns) : columns}
        dataSource={items}
        components={{ body: { row: SortableRow } }}
        size={compact ? "small" : undefined}
        // Điện thoại: bề rộng cột cố định (compactCols) — cột tên lấy phần còn lại
        tableLayout={compact ? "fixed" : undefined}
        pagination={false}
        scroll={compact ? undefined : { x: "max-content" }}
      />
    </SortableList>
  );
}
