import { SearchOutlined } from "@ant-design/icons";
import { Flex, Grid, Input, Segmented, Select } from "antd";
import { useState } from "react";
import { FilterButton, FilterField, FilterSheet } from "@/components/filter-sheet";
import { defaultInventoryFilters, sortOptions, statusLabels, statusOrder, type InventoryFilters, type InventoryStatus } from "@/lib/inventory/filters";
import { categoryLabels } from "@/lib/inventory/stock";
import { materialCategories } from "@/lib/inventory/types";

type Props = {
  status: InventoryStatus;
  onStatus: (s: InventoryStatus) => void;
  count: (s: InventoryStatus) => number;
  filters: InventoryFilters;
  onChange: (f: InventoryFilters) => void;
  // Số nguyên liệu khớp bộ lọc (nút cuối bảng lọc trên điện thoại)
  total: number;
};

// Hàng 1: trạng thái tồn. Hàng 2: tìm + loại + sắp xếp.
// Điện thoại: trạng thái cuộn ngang, rồi ô tìm + nút Lọc (loại, sắp xếp trong bảng lọc từ dưới lên)
export function InventoryToolbar({ status, onStatus, count, filters, onChange, total }: Props) {
  const mobile = Grid.useBreakpoint().sm === false;
  const [sheet, setSheet] = useState(false);
  const active = [filters.category, filters.sort !== defaultInventoryFilters.sort].filter(Boolean).length;
  const search = (
    <Input
      allowClear
      prefix={<SearchOutlined style={{ color: "#6b6b6b" }} />}
      placeholder="Tên hoặc mã nguyên liệu…"
      aria-label="Tìm nguyên liệu"
      value={filters.q}
      onChange={(e) => onChange({ ...filters, q: e.target.value })}
      style={{ flex: "1 1 260px", minWidth: 0 }}
    />
  );
  const category = (
    <Select
      allowClear
      aria-label="Loại nguyên liệu"
      placeholder="Mọi loại"
      value={filters.category}
      onChange={(category) => onChange({ ...filters, category })}
      options={materialCategories.map((c) => ({ value: c, label: categoryLabels[c] }))}
      style={mobile ? undefined : { flex: "0 1 180px", minWidth: 140 }}
    />
  );
  const sort = (
    <Select aria-label="Sắp xếp" value={filters.sort} onChange={(sort) => onChange({ ...filters, sort })} options={sortOptions} style={mobile ? undefined : { flex: "0 1 180px", minWidth: 150 }} />
  );

  return (
    <Flex vertical gap={mobile ? 10 : 12}>
      <Segmented<InventoryStatus>
        value={status}
        onChange={onStatus}
        aria-label="Trạng thái tồn"
        options={statusOrder.map((s) => ({ value: s, label: `${statusLabels[s]} · ${count(s)}` }))}
        style={{ maxWidth: "100%", overflowX: "auto", width: "fit-content" }}
      />
      {mobile ? (
        <Flex gap={8} align="center">
          {search}
          <FilterButton active={active} onClick={() => setSheet(true)} />
          <FilterSheet
            open={sheet}
            onClose={() => setSheet(false)}
            title="Lọc nguyên liệu"
            result={`${total} nguyên liệu`}
            active={active}
            onClear={() => onChange({ ...filters, category: undefined, sort: defaultInventoryFilters.sort })}
          >
            <FilterField label="Loại nguyên liệu">{category}</FilterField>
            <FilterField label="Sắp xếp">{sort}</FilterField>
          </FilterSheet>
        </Flex>
      ) : (
        <Flex wrap gap={12} align="center">
          {search}
          {category}
          {sort}
        </Flex>
      )}
    </Flex>
  );
}
