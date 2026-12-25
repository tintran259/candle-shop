import { PlusOutlined, ReloadOutlined, SwapOutlined } from "@ant-design/icons";
import { Button, Card, Empty, Flex, Grid, Popconfirm, Typography } from "antd";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { InventoryToolbar } from "@/components/inventory/inventory-toolbar";
import { MaterialDrawer } from "@/components/inventory/material-drawer";
import { MaterialTable } from "@/components/inventory/material-table";
import { MovementModal, type ManualMovement } from "@/components/inventory/movement-modal";
import { PurchasePanel } from "@/components/inventory/purchase-panel";
import { RestockPanel } from "@/components/inventory/restock-panel";
import { InventorySkeleton } from "@/components/skeletons";
import { StatStrip, type PageStat } from "@/components/stat-strip";
import { useInventory } from "@/hooks/use-inventory";
import { useProducts } from "@/hooks/use-products";
import { useStockHold } from "@/hooks/use-stock-hold";
import { useSaving } from "@/hooks/use-saving";
import { applyInventoryFilters, defaultInventoryFilters, matchStatus, statusOrder, type InventoryFilters, type InventoryStatus } from "@/lib/inventory/filters";
import { lotTotal } from "@/lib/costs";
import { formatMoneyShort } from "@/lib/format";
import { materialLevel, materialUsage, movementLabels } from "@/lib/inventory/stock";
import { useDrawerTarget, useOpenParam } from "@/lib/use-open-param";
import { usePageQuery } from "@/lib/use-page-query";
import { REMOTE } from "@/lib/data-mode";
import { useTitle } from "@/lib/use-title";
import { PriceListButton } from "@/components/price-list/price-list-button";

// Kho nguyên liệu của xưởng: số tồn, ngưỡng cảnh báo, phiếu nhập/xuất/kiểm kê. Công thức sản phẩm / đơn chọn nguyên liệu ở đây.
export function InventoryPage() {
  useTitle("Kho nguyên liệu");
  const { saving, run } = useSaving();
  const api = useInventory();
  const { held } = useStockHold();
  const products = useProducts();
  const loading = api.loading || products.loading;
  const phone = Grid.useBreakpoint().sm === false;
  const usage = useMemo(() => materialUsage(products.products, api.materials), [products.products, api.materials]);
  const [filters, setFiltersState] = useState<InventoryFilters>(defaultInventoryFilters);

  // Trạng thái lọc nằm trên URL (?status=out) — thông báo trên header link thẳng tới
  const [params] = useSearchParams();
  const status = (statusOrder as string[]).includes(params.get("status") ?? "") ? (params.get("status") as InventoryStatus) : "all";
  const items = useMemo(() => applyInventoryFilters(api.materials, status, filters, usage), [api.materials, status, filters, usage]);
  const pager = usePageQuery(loading ? undefined : items.length);
  const { paginationProps } = pager;
  const pagination = useMemo(() => paginationProps(items.length, "nguyên liệu"), [paginationProps, items.length]);
  const setFilters = (f: InventoryFilters) => {
    setFiltersState(f);
    pager.resetPage();
  };
  const setStatus = (s: InventoryStatus) => pager.go(1, pager.limit, { status: s === "all" ? null : s });

  // Nguyên liệu đang mở (?material=id | new)
  const [openId, setOpenId] = useOpenParam("material");
  const { shown, key: drawerKey } = useDrawerTarget(openId);
  const current = shown && shown !== "new" ? api.materials.find((m) => m.id === shown) : undefined;

  // Phiếu kho nhanh — setter truyền thẳng xuống bảng (giữ nguyên tham chiếu, bảng memo không render lại)
  const [moving, setMoving] = useState<{ materialId?: string; type?: ManualMovement } | null>(null);
  // Mỗi lần mở modal là một phiên mới (key đổi) → form lấy đúng nguyên liệu vừa bấm, không giữ lựa chọn lần trước
  const { key: movingKey } = useDrawerTarget(moving ? `${moving.materialId ?? ""}:${moving.type ?? ""}` : null);

  if (loading) return <InventorySkeleton />;

  const { materials } = api;
  const out = materials.filter((m) => materialLevel(m) === "out");
  const low = materials.filter((m) => materialLevel(m) === "low");
  const count = (s: InventoryStatus) => materials.filter((m) => matchStatus(m, s, usage)).length;

  // Giá trị tồn: tồn × giá nhập bình quân của nguyên liệu có theo dõi tồn và có giá
  const stockValue = materials.reduce((s, m) => s + (m.tracked && m.unitCost !== undefined ? Math.max(0, m.stock) * m.unitCost : 0), 0);
  const stats: PageStat[] = [
    { label: "Nguyên liệu", value: materials.length, note: `Giá trị tồn ${formatMoneyShort(stockValue)}`, tone: "secondary" },
    { label: "Sắp hết", value: low.length, color: low.length ? "#d46b08" : undefined },
    { label: "Hết hàng", value: out.length, color: out.length ? "#cf1322" : undefined },
    { label: "Chưa dùng", value: count("unused") },
  ];

  return (
    <Flex vertical gap={phone ? 12 : 16}>
      <Flex justify="space-between" align="flex-end" wrap gap={phone ? 12 : 16}>
        <div>
          <Typography.Title level={3} style={{ marginBottom: phone ? 0 : 4 }}>
            Kho nguyên liệu
          </Typography.Title>
          {!phone && <Typography.Text type="secondary">Tồn kho của xưởng — đơn hàng giữ và trừ Kho theo công thức của sản phẩm và nến theo yêu cầu.</Typography.Text>}
        </div>
        <Flex gap={8} wrap className="page-actions">
          {!REMOTE && (
            <Popconfirm title="Khôi phục dữ liệu mẫu?" description="Số tồn và lịch sử kho trên trình duyệt này sẽ mất." okText="Khôi phục" cancelText="Hủy" onConfirm={api.reset}>
              <Button icon={<ReloadOutlined />}>Dữ liệu mẫu</Button>
            </Popconfirm>
          )}
          <PriceListButton />
          <div className="mobile-dock">
            <Button icon={<SwapOutlined />} onClick={() => setMoving({})}>
              Phiếu kho
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpenId("new")}>
              Thêm nguyên liệu
            </Button>
          </div>
        </Flex>
      </Flex>

      <StatStrip stats={stats} label="Tổng quan kho" />

      <PurchasePanel onOpen={setOpenId} />

      {out.length + low.length > 0 && <RestockPanel out={out} low={low} usage={usage} onOpen={setOpenId} />}

      <Card styles={{ body: { padding: phone ? 12 : 16 } }}>
        <InventoryToolbar status={status} onStatus={setStatus} count={count} filters={filters} onChange={setFilters} total={items.length} />
      </Card>

      <Card styles={{ body: { padding: 12 } }}>
        {items.length ? (
          <MaterialTable items={items} usage={usage} held={held} pagination={pagination} onOpen={setOpenId} onReceive={setMoving} />
        ) : !materials.length ? (
          // Kho trống khác với lọc không ra kết quả — hướng admin thêm nguyên liệu đầu tiên
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Kho chưa có nguyên liệu nào. Thêm sáp, tinh dầu, hũ… để dựng công thức sản phẩm.">
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpenId("new")}>
              Thêm nguyên liệu đầu tiên
            </Button>
          </Empty>
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có nguyên liệu khớp bộ lọc.">
            <Button
              onClick={() => {
                setFilters(defaultInventoryFilters);
                setStatus("all");
              }}
            >
              Xóa bộ lọc
            </Button>
          </Empty>
        )}
      </Card>

      <MaterialDrawer
        key={`material:${drawerKey}`}
        open={openId !== null && (openId === "new" || !!current)}
        material={current}
        usage={current ? (usage.get(current.id) ?? []) : []}
        api={api}
        onClose={() => setOpenId(null)}
      />

      <MovementModal
        key={`movement:${movingKey}`}
        open={moving !== null}
        materials={materials}
        preset={moving ?? undefined}
        onCancel={() => setMoving(null)}
        saving={saving}
        onSubmit={async (v) => {
          const name = materials.find((m) => m.id === v.materialId)?.name;
          if (await run(() => api.move(v.materialId, v.type, v.amount, v.note, v.type === "in" ? lotTotal(v.lot) : undefined), `${movementLabels[v.type]}: ${name}`)) setMoving(null);
        }}
      />
    </Flex>
  );
}
