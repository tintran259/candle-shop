import { EditOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Empty, Flex, Grid, Pagination, Typography } from "antd";
import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { ProductDrawer } from "@/components/products/product-drawer";
import { copyProduct, fromCancelled } from "@/components/products/product-form";
import { ProductGrid } from "@/components/products/product-grid";
import { ProductTable } from "@/components/products/product-table";
import { ProductToolbar } from "@/components/products/product-toolbar";
import { ProductsSkeleton } from "@/components/skeletons";
import { StatStrip } from "@/components/stat-strip";
import { useCancelledProducts } from "@/hooks/use-cancelled-products";
import { useProductDraft } from "@/hooks/use-product-draft";
import { useProducts } from "@/hooks/use-products";
import { useCategories } from "@/hooks/use-categories";
import { useInventory } from "@/hooks/use-inventory";
import { useSettings } from "@/hooks/use-settings";
import { toMap } from "@/lib/inventory/stock";
import { productsToReview } from "@/lib/products/pricing";
import { applyFilters, defaultFilters, type ProductFilters, type ViewMode } from "@/lib/products/filters";
import { discountPercent } from "@/lib/products/labels";
import { useDrawerTarget, useOpenParam } from "@/lib/use-open-param";
import { usePageQuery } from "@/lib/use-page-query";
import { useTablet } from "@/lib/use-media";
import { useTitle } from "@/lib/use-title";
import { defaultShippingFee } from "@/lib/settings/types";
import { PriceListButton } from "@/components/price-list/price-list-button";
import { ProductCardsButton } from "@/components/product-cards/product-cards-button";

// Sản phẩm trưng bày: mẫu nến hiện trên web để khách đặt, có công thức nguyên liệu, không giữ số tồn thành phẩm
export function ProductsPage() {
  useTitle("Sản phẩm trưng bày");
  const api = useProducts();
  const cancelled = useCancelledProducts();
  // Sản phẩm đang thêm dở: nút Thêm sản phẩm thành Tiếp tục sản phẩm nháp
  const { draft } = useProductDraft();
  const screens = Grid.useBreakpoint();
  const phone = screens.sm === false;
  const tablet = useTablet();
  // ?category= / ?concept= từ trang Danh mục / Concept: mở sẵn bộ lọc theo mục đó
  const [params] = useSearchParams();
  const [filters, setFiltersState] = useState<ProductFilters>(() => ({ ...defaultFilters, categoryId: params.get("category") ?? undefined, conceptId: params.get("concept") ?? undefined }));
  // Giá vốn theo giá nhập hiện tại: giá nhập tăng sau khi tạo sản phẩm thì báo lại ở đây
  const inventory = useInventory();
  const { settings } = useSettings();
  const review = useMemo(() => productsToReview(api.products, toMap(inventory.materials), { ...settings, shipping: defaultShippingFee(settings) }), [api.products, inventory.materials, settings]);
  // Memo để bảng/lưới (memo) chỉ render lại khi dữ liệu/bộ lọc/trang đổi — không phải khi mở drawer
  // Lọc theo danh mục cha gồm cả sản phẩm của danh mục con
  const { family } = useCategories();
  const items = useMemo(() => applyFilters(api.products, filters, review, family), [api.products, filters, review, family]);
  const pager = usePageQuery(api.loading ? undefined : items.length);
  const { paginationProps, paginate } = pager;
  const pagination = useMemo(() => paginationProps(items.length, "sản phẩm"), [paginationProps, items.length]);
  const pageItems = useMemo(() => paginate(items).pageItems, [paginate, items]);
  // Đổi bộ lọc thì quay về trang 1
  const setFilters = (f: ProductFilters) => {
    setFiltersState(f);
    pager.resetPage();
  };
  const [view, setView] = useState<ViewMode | null>(null);
  // Trên URL (?edit=): null = đóng, "new" = thêm mới, "from:<id>" = tạo từ nến hủy đơn, "copy:<id>" = nhân bản, còn lại là id đang sửa
  const [editing, setEditing] = useOpenParam("edit");
  const copyTo = useCallback((id: string) => setEditing(`copy:${id}`), [setEditing]);

  const { products } = api;
  // Điện thoại, máy tính bảng mặc định xem dạng lưới: bảng 8 cột không vừa
  const mode: ViewMode = view ?? (tablet ? "grid" : "table");
  // Đóng drawer thì URL bỏ ?edit= ngay — giữ mục cũ (cùng key) để drawer trượt ra có hiệu ứng
  const { shown, key: drawerKey } = useDrawerTarget(editing);
  const current = shown && shown !== "new" ? products.find((p) => p.id === shown) : undefined;

  // Cây nến đã xử lý rồi thì không tạo lại được
  const fromItem = shown?.startsWith("from:") ? cancelled.items.find((c) => c.id === shown.slice(5) && c.status === "pending") : undefined;

  const copyOf = shown?.startsWith("copy:") ? products.find((p) => p.id === shown.slice(5)) : undefined;

  if (api.loading || cancelled.loading || inventory.loading) return <ProductsSkeleton />;

  const map = toMap(inventory.materials);
  const prefill = fromItem ? fromCancelled(fromItem, api.products, fromItem.recipe ?? [], map) : copyOf && copyProduct(copyOf, api.products, map);

  const stats = [
    { label: "Sản phẩm", value: products.length },
    { label: "Đang bán", value: products.filter((p) => p.status === "active").length },
    { label: "Đang giảm giá", value: products.filter((p) => discountPercent(p) > 0).length },
    { label: "Nổi bật", value: products.filter((p) => p.isFeatured).length },
  ];

  return (
    <Flex vertical gap={phone ? 12 : 16}>
      <Flex justify="space-between" align="flex-end" wrap gap={phone ? 12 : 16}>
        <div>
          <Typography.Title level={3} style={{ marginBottom: phone ? 0 : 4 }}>
            Sản phẩm trưng bày
          </Typography.Title>
          {/* Điện thoại: bỏ dòng giới thiệu — nhường chỗ cho danh sách */}
          {!phone && <Typography.Text type="secondary">Mẫu nến hiện trên web để khách đặt, xưởng làm trong 2–3 ngày. Dựng từ nguyên liệu trong Kho, giữ và trừ Kho theo công thức.</Typography.Text>}
        </div>
        <Flex gap={8} wrap className="page-actions">
          <PriceListButton />
          <ProductCardsButton />
          <div className="mobile-dock">
            <Button type="primary" icon={draft ? <EditOutlined /> : <PlusOutlined />} onClick={() => setEditing("new")}>
              {draft ? "Tiếp tục sản phẩm nháp" : "Thêm sản phẩm"}
            </Button>
          </div>
        </Flex>
      </Flex>

      <StatStrip stats={stats} label="Tổng quan sản phẩm" />

      {(review.size > 0 || filters.review) && (
        <Alert
          type="warning"
          showIcon
          title={review.size ? `${review.size} sản phẩm cần xem lại giá bán` : "Không còn sản phẩm nào cần xem lại giá"}
          description={`Giá bán (hoặc giá giảm) thấp hơn giá vốn công thức theo giá nhập hiện tại trong Kho, hoặc lãi dưới ${settings.minMargin}%.`}
          action={<Button onClick={() => setFilters({ ...filters, review: !filters.review })}>{filters.review ? "Xem tất cả" : "Chỉ xem các sản phẩm này"}</Button>}
        />
      )}

      <Card styles={{ body: { padding: phone ? 12 : 16 } }}>
        <ProductToolbar
          count={items.length}
          filters={filters}
          onChange={setFilters}
          counts={{
            all: products.length,
            active: products.filter((p) => p.status === "active").length,
            hidden: products.filter((p) => p.status === "hidden").length,
          }}
          view={mode}
          onViewChange={setView}
        />
      </Card>

      {items.length === 0 ? (
        <Card>
          <Empty description={products.length ? "Không có sản phẩm khớp bộ lọc." : "Chưa có sản phẩm nào."} image={Empty.PRESENTED_IMAGE_SIMPLE}>
            {products.length ? (
              <Button onClick={() => setFilters(defaultFilters)}>Xóa bộ lọc</Button>
            ) : (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing("new")}>
                Thêm sản phẩm đầu tiên
              </Button>
            )}
          </Empty>
        </Card>
      ) : mode === "table" ? (
        <Card styles={{ body: { padding: 12 } }}>
          <ProductTable items={items} api={api} onEdit={setEditing} onCopy={copyTo} pagination={pagination} review={review} />
        </Card>
      ) : (
        <Flex vertical gap={16}>
          <ProductGrid items={pageItems} api={api} onEdit={setEditing} onCopy={copyTo} review={review} />
          <Card styles={{ body: { padding: "12px 16px" } }}>
            <Flex justify="center">
              <Pagination {...pagination} />
            </Flex>
          </Card>
        </Flex>
      )}

      <ProductDrawer
        key={drawerKey}
        open={editing !== null && (editing === "new" || !!current || !!fromItem || !!copyOf)}
        product={current}
        prefill={prefill}
        title={copyOf && "Nhân bản sản phẩm"}
        source={
          fromItem
            ? `Lấy từ nến của đơn hủy ${fromItem.orderCode}. Kiểm tra lại thông tin trước khi tạo.`
            : copyOf && `Bản sao của “${copyOf.name}” — đổi tên, mùi hương, ảnh rồi lưu. Bản sao để Tạm ẩn, bật Đang bán khi sẵn sàng.`
        }
        api={api}
        onCreated={fromItem && ((p) => cancelled.save(fromItem.id, { status: "converted", displayProductId: p.id }))}
        onClose={() => setEditing(null)}
      />
    </Flex>
  );
}
