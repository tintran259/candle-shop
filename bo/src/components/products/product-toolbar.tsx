import { AppstoreOutlined, SearchOutlined, UnorderedListOutlined } from "@ant-design/icons";
import { Button, Flex, Grid, Input, Segmented, Select } from "antd";
import { useState } from "react";
import { FilterButton, FilterField, FilterSheet } from "@/components/filter-sheet";
import { defaultFilters, type ProductFilters, type ViewMode } from "@/lib/products/filters";
import { useCategories } from "@/hooks/use-categories";
import { useConcepts } from "@/hooks/use-concepts";
import { sizeLabels, sortOptions, toOptions } from "@/lib/products/labels";

type Props = {
  filters: ProductFilters;
  onChange: (f: ProductFilters) => void;
  counts: Record<ProductFilters["status"], number>;
  view: ViewMode;
  onViewChange: (v: ViewMode) => void;
  // Số sản phẩm khớp bộ lọc (nút cuối bảng lọc trên điện thoại)
  count: number;
};

// Thanh lọc 2 hàng: (1) trạng thái · sắp xếp + kiểu xem, (2) tìm kiếm + bộ lọc thuộc tính.
// Điện thoại: trạng thái cả hàng, rồi ô tìm + nút Lọc (sắp xếp, danh mục, concept, kích thước trong bảng lọc từ dưới lên) + kiểu xem
export function ProductToolbar({ filters, onChange, counts, view, onViewChange, count }: Props) {
  const categories = useCategories();
  const concepts = useConcepts();
  const mobile = Grid.useBreakpoint().sm === false;
  const [sheet, setSheet] = useState(false);
  const set = (patch: Partial<ProductFilters>) => onChange({ ...filters, ...patch });
  const dirty = filters.q || filters.status !== "all" || filters.categoryId || filters.conceptId || filters.size;
  // Số bộ lọc trong bảng lọc đang bật (cả sắp xếp khác mặc định)
  const active = [filters.categoryId, filters.conceptId, filters.size, filters.sort !== defaultFilters.sort].filter(Boolean).length;

  const status = (
    <Segmented<ProductFilters["status"]>
      value={filters.status}
      onChange={(status) => set({ status })}
      aria-label="Trạng thái"
      block={mobile}
      options={[
        { value: "all", label: `Tất cả · ${counts.all}` },
        { value: "active", label: `Đang bán · ${counts.active}` },
        { value: "hidden", label: `Tạm ẩn · ${counts.hidden}` },
      ]}
    />
  );
  const sort = <Select aria-label="Sắp xếp" value={filters.sort} onChange={(sort) => set({ sort })} options={sortOptions.map((o) => ({ ...o }))} style={mobile ? undefined : { width: 160 }} />;
  const viewMode = (
    <Segmented<ViewMode>
      value={view}
      onChange={onViewChange}
      aria-label="Kiểu xem"
      options={[
        { value: "table", icon: <UnorderedListOutlined />, title: "Xem dạng bảng" },
        { value: "grid", icon: <AppstoreOutlined />, title: "Xem dạng lưới" },
      ]}
    />
  );
  const search = (
    <Input
      allowClear
      prefix={<SearchOutlined style={{ color: "#6b6b6b" }} />}
      placeholder="Tìm theo tên hoặc slug…"
      aria-label="Tìm sản phẩm"
      value={filters.q}
      onChange={(e) => set({ q: e.target.value })}
      style={{ flex: "1 1 240px", minWidth: 0 }}
    />
  );
  const fields = [
    <Select
      key="category"
      allowClear
      placeholder={mobile ? "Tất cả" : "Danh mục"}
      aria-label="Lọc theo danh mục"
      value={filters.categoryId}
      onChange={(categoryId) => set({ categoryId })}
      options={categories.tree.map((c) => ({ value: c.id, label: categories.path(c.id) }))}
      style={mobile ? undefined : { flex: "0 1 160px", minWidth: 130 }}
    />,
    <Select
      key="concept"
      allowClear
      placeholder={mobile ? "Tất cả" : "Concept"}
      aria-label="Lọc theo concept"
      value={filters.conceptId}
      onChange={(conceptId) => set({ conceptId })}
      options={concepts.items.map((c) => ({ value: c.id, label: c.name.vi }))}
      style={mobile ? undefined : { flex: "0 1 150px", minWidth: 120 }}
    />,
    <Select
      key="size"
      allowClear
      placeholder={mobile ? "Tất cả" : "Kích thước"}
      aria-label="Lọc theo kích thước"
      value={filters.size}
      onChange={(size) => set({ size })}
      options={toOptions(sizeLabels)}
      style={mobile ? undefined : { flex: "0 1 150px", minWidth: 120 }}
    />,
  ];

  if (mobile)
    return (
      <Flex vertical gap={10}>
        {status}
        <Flex gap={8} align="center">
          {search}
          <FilterButton active={active} onClick={() => setSheet(true)} />
          {viewMode}
        </Flex>
        <FilterSheet
          open={sheet}
          onClose={() => setSheet(false)}
          title="Lọc sản phẩm"
          result={`${count} sản phẩm`}
          active={active}
          onClear={() => onChange({ ...filters, categoryId: undefined, conceptId: undefined, size: undefined, sort: defaultFilters.sort })}
        >
          <FilterField label="Sắp xếp">{sort}</FilterField>
          <FilterField label="Danh mục">{fields[0]}</FilterField>
          <FilterField label="Concept">{fields[1]}</FilterField>
          <FilterField label="Kích thước">{fields[2]}</FilterField>
        </FilterSheet>
      </Flex>
    );

  return (
    <Flex vertical gap={12}>
      <Flex wrap gap={12} align="center" justify="space-between">
        {status}
        <Flex gap={8} align="center">
          {sort}
          {viewMode}
        </Flex>
      </Flex>

      <Flex wrap gap={12} align="center">
        {search}
        {fields}
        {dirty && (
          <Button type="link" onClick={() => onChange({ ...defaultFilters, sort: filters.sort })} style={{ paddingInline: 4 }}>
            Xóa bộ lọc
          </Button>
        )}
      </Flex>
    </Flex>
  );
}
