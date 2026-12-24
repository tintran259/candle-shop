import { DownloadOutlined, SwapOutlined } from "@ant-design/icons";
import { Button, Card, Flex, Grid, Pagination, Spin, Typography } from "antd";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { MovementList } from "@/components/inventory/movement-list";
import { MovementToolbar } from "@/components/inventory/movement-toolbar";
import { MovementModal, type ManualMovement } from "@/components/inventory/movement-modal";
import { StatStrip } from "@/components/stat-strip";
import { ListPageSkeleton, ToolbarSkeleton } from "@/components/skeletons";
import { useInventory, useInventoryWrites } from "@/hooks/use-inventory";
import { useSaving } from "@/hooks/use-saving";
import { lotTotal } from "@/lib/costs";
import { formatMoneyShort } from "@/lib/format";
import { exportMovementsXlsx, filterMovements, movementTotals, movementTypes, type MovementFilters, type MovementPage } from "@/lib/inventory/movements";
import { movementLabels } from "@/lib/inventory/stock";
import type { MovementType, StockMovement } from "@/lib/inventory/types";
import { api as api_ } from "@/lib/api";
import { REMOTE } from "@/lib/data-mode";
import { useDebounced, useServerPage } from "@/lib/use-server-page";
import { useDrawerTarget } from "@/lib/use-open-param";
import { usePageQuery } from "@/lib/use-page-query";
import { useTitle } from "@/lib/use-title";

// Lịch sử nhập / xuất / kiểm kê / sản xuất / trừ theo đơn / sửa giá của mọi nguyên liệu. Bộ lọc nằm trên URL để gửi link được
export function StockMovementsPage() {
  useTitle("Phiếu kho");
  const { saving, run } = useSaving();
  const api = useInventory();
  const navigate = useNavigate();
  const phone = Grid.useBreakpoint().sm === false;
  const [params] = useSearchParams();
  const type = (movementTypes as string[]).includes(params.get("type") ?? "") ? (params.get("type") as MovementType) : undefined;
  const filters: MovementFilters = {
    type,
    materialId: params.get("material") ?? undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
    q: params.get("q") ?? undefined,
  };
  // Lọc / tìm / phân trang ở BE (GET /admin/stock-movements/page); tìm kiếm đợi ngừng gõ. Ghi phiếu / Kho tới BE xong thì tải lại trang ở nền
  const q = useDebounced(filters.q ?? "");
  const rawPage = Math.max(1, Number(params.get("page")) || 1);
  const limit = Number(params.get("limit")) || 10;
  const query = new URLSearchParams(Object.entries({ ...filters, q, page: String(rawPage), limit: String(limit) }).filter((e): e is [string, string] => !!e[1])).toString();
  const writes = useInventoryWrites();
  const { data, loading } = useServerPage<MovementPage>(
    `stock-movements?${query}`,
    () => api_<MovementPage>("GET", `/admin/stock-movements/page?${query}`),
    () => {
      const all = filterMovements(api.movements, api.materials, { ...filters, q });
      return { items: all.slice((rawPage - 1) * limit, rawPage * limit), total: all.length, totals: movementTotals(all) };
    },
    REMOTE ? [writes] : [api.movements, api.materials],
  );
  const total = data?.total ?? 0;
  const pager = usePageQuery(api.loading || !data ? undefined : total);
  // Đổi bộ lọc thì về trang 1
  const setFilter = (extra: Record<string, string | null>) => pager.go(1, pager.limit, extra);

  // Ghi phiếu kho ngay trên trang
  const [moving, setMoving] = useState<{ materialId?: string; type?: ManualMovement } | null>(null);
  const { key: movingKey } = useDrawerTarget(moving ? `${moving.materialId ?? ""}:${moving.type ?? ""}` : null);

  if (api.loading || !data)
    return <ListPageSkeleton label="Đang tải phiếu kho…" toolbar={<ToolbarSkeleton rows={[{ fields: [{ flex: "1 1 260px" }, { width: 160 }, { width: 200 }, { width: 240 }] }]} />} />;

  const { totals, items: pageItems } = data;
  // Xuất Excel: mọi phiếu khớp bộ lọc (không chỉ trang đang xem)
  const exportAll = async () => {
    const list = REMOTE
      ? await api_<StockMovement[]>("GET", `/admin/stock-movements?${new URLSearchParams(Object.entries({ ...filters, limit: "5000" }).filter((e): e is [string, string] => !!e[1]))}`)
      : filterMovements(api.movements, api.materials, filters);
    exportMovementsXlsx(list, api.materials);
  };
  const filtered = !!(filters.type || filters.materialId || filters.from || filters.to || filters.q);
  const stats = [
    { label: "Số phiếu", value: totals.count, note: filtered ? "Theo bộ lọc" : "Tất cả phiếu đang lưu" },
    { label: "Tiền nhập", value: formatMoneyShort(totals.lotMoney), note: "Tổng tiền lô các phiếu Nhập thêm" },
    { label: "Phiếu cộng tồn", value: totals.inCount, note: "Nhập thêm, thành phẩm sản xuất, kiểm kê tăng" },
    { label: "Phiếu trừ tồn", value: totals.outCount, note: "Xuất, theo đơn, nguyên liệu dùng sản xuất" },
  ];

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="flex-end" wrap gap={16}>
        <div>
          <Typography.Title level={3} style={{ marginBottom: 4 }}>
            Phiếu kho
          </Typography.Title>
          <Typography.Text type="secondary">
            Mọi lần nhập, xuất, kiểm kê, sản xuất, trừ theo đơn và sửa giá. Số tồn từng nguyên liệu ở <Link to="/inventory">Kho nguyên liệu</Link>.
          </Typography.Text>
        </div>
        <Flex gap={8} wrap>
          <Button icon={<DownloadOutlined />} disabled={!total} onClick={exportAll}>
            Xuất Excel
          </Button>
          <div className="mobile-dock">
            <Button type="primary" icon={<SwapOutlined />} onClick={() => setMoving({})}>
              Ghi phiếu kho
            </Button>
          </div>
        </Flex>
      </Flex>

      {/* Điện thoại: dải thẻ nhỏ cuộn ngang như các trang khác, bỏ dòng giải thích dài */}
      <StatStrip stats={stats.map((s) => ({ ...s, note: phone ? undefined : s.note, tone: "secondary" as const }))} label="Tổng quan phiếu kho" />

      <Card styles={{ body: { padding: phone ? 12 : 24 } }}>
        <MovementToolbar filters={filters} setFilter={setFilter} materials={api.materials} count={total} />
      </Card>

      {/* đang tải trang khác: giữ trang cũ, mờ đi — không nháy trống */}
      <Card styles={{ body: { paddingTop: 4 } }} aria-busy={loading}>
        {/* Đổi bộ lọc / trang: giữ danh sách cũ, phủ vòng quay đang tải */}
        <Spin spinning={loading} delay={120}>
          <MovementList
            items={pageItems}
            materials={api.materials}
            showMaterial
            onOpenMaterial={(id) => navigate(`/inventory?material=${id}`)}
            onBatch={(batch) => setFilter({ q: batch })}
            empty={filtered ? "Không có phiếu khớp bộ lọc." : undefined}
          />
        </Spin>
        {total > 0 && (
          <Flex justify="center" style={{ marginTop: 16 }}>
            <Pagination {...pager.paginationProps(total, "phiếu")} />
          </Flex>
        )}
      </Card>

      <MovementModal
        key={movingKey}
        open={moving !== null}
        materials={api.materials}
        preset={moving ?? undefined}
        onCancel={() => setMoving(null)}
        saving={saving}
        onSubmit={async (v) => {
          const name = api.materials.find((m) => m.id === v.materialId)?.name;
          if (await run(() => api.move(v.materialId, v.type, v.amount, v.note, v.type === "in" ? lotTotal(v.lot) : undefined), `${movementLabels[v.type]}: ${name}`)) setMoving(null);
        }}
      />
    </Flex>
  );
}
