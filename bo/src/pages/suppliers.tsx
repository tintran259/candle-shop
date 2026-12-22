import { LinkOutlined, MessageOutlined, PhoneOutlined, PlusOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Card, Empty, Flex, Input, Typography } from "antd";
import { useMemo, useState } from "react";
import { CategoriesSkeleton } from "@/components/skeletons";
import { SupplierAvatar } from "@/components/suppliers/supplier-avatar";
import { SupplierDrawer } from "@/components/suppliers/supplier-drawer";
import { useSuppliers } from "@/hooks/use-suppliers";
import { formatNumber } from "@/lib/format";
import { zaloLink } from "@/lib/messages";
import { linkHost, type Supplier } from "@/lib/suppliers/types";
import { useTitle } from "@/lib/use-title";

// Bỏ dấu để tìm không phân biệt dấu ("sap" khớp "Sáp")
const plain = (s = "") =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase();

// Bán hàng › Nguồn sỉ (docs/pages/suppliers.md): danh bạ nơi mua sỉ nguyên liệu — gọi, nhắn Zalo, mở link ngay trên thẻ
export function SuppliersPage() {
  useTitle("Nguồn sỉ");
  const { suppliers, loading } = useSuppliers();
  const [query, setQuery] = useState("");
  // undefined: drawer đóng; null: thêm mới
  const [editing, setEditing] = useState<Supplier | null | undefined>(undefined);
  const shown = useMemo(() => {
    const q = plain(query.trim());
    return q ? suppliers.filter((s) => plain([s.name, s.description, s.phone, s.link].join(" ")).includes(q)) : suppliers;
  }, [suppliers, query]);

  if (loading) return <CategoriesSkeleton />;

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="flex-end" wrap gap={16}>
        <div>
          <Typography.Title level={3} style={{ marginBottom: 4 }}>
            Nguồn sỉ
          </Typography.Title>
          <Typography.Text type="secondary">Danh bạ nơi mua sỉ nguyên liệu: sáp, hũ, bấc, hương liệu, bao bì… Bấm số để gọi hoặc nhắn Zalo, bấm link để mở shop.</Typography.Text>
        </div>
        <div className="mobile-dock">
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing(null)}>
            Thêm nguồn sỉ
          </Button>
        </div>
      </Flex>

      <Card styles={{ body: { padding: 12 } }}>
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Tìm theo tên, mô tả, số điện thoại, link…"
          aria-label="Tìm nguồn sỉ"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ maxWidth: 420 }}
        />
        <Typography.Text type="secondary" style={{ display: "block", marginTop: 8, fontSize: 13 }}>
          {query.trim() ? `${formatNumber(shown.length)} / ${formatNumber(suppliers.length)} nguồn sỉ` : `${formatNumber(suppliers.length)} nguồn sỉ`}
        </Typography.Text>
      </Card>

      {shown.length === 0 ? (
        <Card>
          <Empty description={suppliers.length ? "Không có nguồn sỉ khớp tìm kiếm" : "Chưa có nguồn sỉ nào"}>
            {!suppliers.length && (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing(null)}>
                Thêm nguồn sỉ đầu tiên
              </Button>
            )}
          </Empty>
        </Card>
      ) : (
        <div className="supplier-grid">
          {shown.map((s) => (
            <SupplierCard key={s.id} supplier={s} onEdit={() => setEditing(s)} />
          ))}
        </div>
      )}

      <SupplierDrawer open={editing !== undefined} supplier={editing ?? null} onClose={() => setEditing(undefined)} />
    </Flex>
  );
}

// Thẻ một nguồn: ảnh / icon, tên, mô tả; hàng nút liên lạc (Gọi, Zalo, Mở link). Bấm phần trên để sửa
function SupplierCard({ supplier: s, onEdit }: { supplier: Supplier; onEdit: () => void }) {
  const zalo = s.phone ? zaloLink(s.phone) : null;
  return (
    <article className="supplier-card">
      <button type="button" className="supplier-card-main" onClick={onEdit} aria-label={`Sửa ${s.name}`}>
        <SupplierAvatar supplier={s} />
        <span className="supplier-card-text">
          <span className="supplier-card-name">{s.name}</span>
          {s.description && <span className="supplier-card-desc">{s.description}</span>}
        </span>
      </button>
      <div className="supplier-card-actions">
        {s.phone && (
          <Button href={`tel:${s.phone.replace(/[^\d+]/g, "")}`} icon={<PhoneOutlined />} aria-label={`Gọi ${s.name}: ${s.phone}`}>
            {s.phone}
          </Button>
        )}
        {zalo && (
          <Button href={zalo} target="_blank" rel="noreferrer" icon={<MessageOutlined />} aria-label={`Nhắn Zalo ${s.name}`}>
            Zalo
          </Button>
        )}
        {s.link && (
          <Button href={s.link} target="_blank" rel="noreferrer" icon={<LinkOutlined />} aria-label={`Mở link ${s.name}: ${linkHost(s.link)}`} className="supplier-card-link">
            {linkHost(s.link)}
          </Button>
        )}
      </div>
    </article>
  );
}
