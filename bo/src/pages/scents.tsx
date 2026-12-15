import { EyeInvisibleOutlined, PlusOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Card, Empty, Flex, Input, Select, Table, Tag, Typography } from "antd";
import { useMemo, useState } from "react";
import { CategoriesSkeleton } from "@/components/skeletons";
import { ScentDrawer } from "@/components/scents/scent-drawer";
import { useInventory } from "@/hooks/use-inventory";
import { useProducts } from "@/hooks/use-products";
import { useScents } from "@/hooks/use-scents";
import { imageUrl } from "@/lib/craft/image-url";
import { formatNumber } from "@/lib/format";
import { familyName, productsOfScent, SCENT_FAMILIES, type Scent } from "@/lib/scents/types";
import { useTitle } from "@/lib/use-title";

const plain = (s = "") =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase();

type Show = "all" | "shown" | "hidden";

// Sản phẩm › Mùi hương (docs/pages/scents.md): thông tin từng mùi cho trang web /mui-huong — nhóm hương, tháp hương, mô tả, ảnh, tinh dầu trong Kho
export function ScentsPage() {
  useTitle("Mùi hương");
  const { scents, loading } = useScents();
  const { materials } = useInventory();
  const { products } = useProducts();
  const [query, setQuery] = useState("");
  const [family, setFamily] = useState<string>();
  const [show, setShow] = useState<Show>("all");
  // undefined: drawer đóng; null: thêm mới
  const [editing, setEditing] = useState<Scent | null | undefined>(undefined);
  const oilNames = useMemo(() => new Map(materials.map((m) => [m.id, m.name])), [materials]);

  const shown = useMemo(() => {
    const q = plain(query.trim());
    return scents.filter(
      (s) =>
        (!q || plain([s.name, s.nameEn, s.tagline, s.topNotes, s.heartNotes, s.baseNotes].join(" ")).includes(q)) &&
        (!family || s.family === family) &&
        (show === "all" || s.published === (show === "shown")),
    );
  }, [scents, query, family, show]);

  if (loading) return <CategoriesSkeleton />;

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="flex-end" wrap gap={16}>
        <div>
          <Typography.Title level={3} style={{ marginBottom: 4 }}>
            Mùi hương
          </Typography.Title>
          <Typography.Text type="secondary">Giới thiệu từng mùi trên trang web “Mùi hương”. Chọn tinh dầu trong Kho để web tự hiện các mẫu nến đang bán có mùi này.</Typography.Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing(null)}>
          Thêm mùi hương
        </Button>
      </Flex>

      <Card styles={{ body: { padding: 12 } }}>
        <Flex gap={8} wrap>
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Tìm theo tên, nốt hương…"
            aria-label="Tìm mùi hương"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ flex: "1 1 240px", maxWidth: 360 }}
          />
          <Select
            allowClear
            aria-label="Lọc nhóm hương"
            placeholder="Mọi nhóm hương"
            value={family}
            onChange={setFamily}
            options={SCENT_FAMILIES.map((f) => ({ value: f.id, label: f.name }))}
            style={{ width: 180 }}
          />
          <Select<Show>
            aria-label="Lọc trạng thái"
            value={show}
            onChange={setShow}
            options={[
              { value: "all", label: "Mọi trạng thái" },
              { value: "shown", label: "Đang hiện trên web" },
              { value: "hidden", label: "Đang ẩn" },
            ]}
            style={{ width: 180 }}
          />
        </Flex>
        <Typography.Text type="secondary" style={{ display: "block", marginTop: 8, fontSize: 13 }}>
          {shown.length === scents.length ? `${formatNumber(scents.length)} mùi hương` : `${formatNumber(shown.length)} / ${formatNumber(scents.length)} mùi hương`}
        </Typography.Text>
      </Card>

      {shown.length === 0 ? (
        <Card>
          <Empty description={scents.length ? "Không có mùi hương khớp bộ lọc" : "Chưa có mùi hương nào"}>
            {!scents.length && (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing(null)}>
                Thêm mùi hương đầu tiên
              </Button>
            )}
          </Empty>
        </Card>
      ) : (
        <Card styles={{ body: { padding: 0 } }}>
          <Table<Scent>
            rowKey="id"
            dataSource={shown}
            pagination={false}
            scroll={{ x: 720 }}
            onRow={(s) => ({ onClick: () => setEditing(s), style: { cursor: "pointer" } })}
            columns={[
              {
                title: "Mùi hương",
                key: "name",
                render: (_, s) => (
                  <Flex gap={12} align="center">
                    {s.image ? (
                      <img src={imageUrl(s.image, 96)} alt="" width={40} height={50} style={{ objectFit: "cover", borderRadius: 6, flex: "none" }} />
                    ) : (
                      <span aria-hidden style={{ width: 40, height: 50, borderRadius: 6, background: "#f3ece4", flex: "none" }} />
                    )}
                    <span>
                      <Typography.Text strong>{s.name}</Typography.Text>
                      {s.tagline && (
                        <Typography.Text type="secondary" style={{ display: "block", fontSize: 12 }} ellipsis>
                          {s.tagline}
                        </Typography.Text>
                      )}
                    </span>
                  </Flex>
                ),
              },
              { title: "Nhóm", key: "family", width: 130, render: (_, s) => <Tag>{familyName(s.family)}</Tag> },
              {
                title: "Tinh dầu",
                key: "oils",
                render: (_, s) =>
                  s.materialIds.length ? s.materialIds.map((id) => <Tag key={id}>{oilNames.get(id) ?? "Đã xóa khỏi Kho"}</Tag>) : <Typography.Text type="secondary">Chưa chọn</Typography.Text>,
              },
              { title: "Mẫu nến", key: "products", width: 90, align: "right", render: (_, s) => formatNumber(productsOfScent(s, products).length) },
              {
                title: "Trên web",
                key: "published",
                width: 110,
                render: (_, s) =>
                  s.published ? (
                    <Tag color="green">Đang hiện</Tag>
                  ) : (
                    <Tag icon={<EyeInvisibleOutlined />} color="default">
                      Ẩn
                    </Tag>
                  ),
              },
            ]}
          />
        </Card>
      )}

      <ScentDrawer open={editing !== undefined} scent={editing ?? null} onClose={() => setEditing(undefined)} />
    </Flex>
  );
}
