import { SearchOutlined } from "@ant-design/icons";
import { Button, DatePicker, Flex, Grid, Input, Select } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { FilterButton, FilterField, FilterSheet } from "@/components/filter-sheet";
import { MaterialSelect } from "@/components/inventory/material-select";
import { movementTypes, type MovementFilters } from "@/lib/inventory/movements";
import { movementLabels } from "@/lib/inventory/stock";
import type { Material, MovementType } from "@/lib/inventory/types";

type Props = {
  filters: MovementFilters;
  // Đổi tham số lọc trên URL (null = bỏ)
  setFilter: (extra: Record<string, string | null>) => void;
  materials: Material[];
  // Số phiếu khớp bộ lọc (nút cuối bảng lọc trên điện thoại)
  count: number;
};

// Lọc phiếu kho: tìm, loại phiếu, nguyên liệu, khoảng ngày. Điện thoại: ô tìm + nút Lọc (bảng lọc từ dưới lên)
export function MovementToolbar({ filters, setFilter, materials, count }: Props) {
  const mobile = Grid.useBreakpoint().sm === false;
  const [sheet, setSheet] = useState(false);
  const active = [filters.type, filters.materialId, filters.from || filters.to].filter(Boolean).length;
  const clear = { type: null, material: null, from: null, to: null };
  const search = (
    <Input
      allowClear
      prefix={<SearchOutlined />}
      placeholder={mobile ? "Nguyên liệu, ghi chú, mã đơn…" : "Tìm nguyên liệu, ghi chú, mã đơn, mã mẻ…"}
      aria-label="Tìm phiếu kho"
      defaultValue={filters.q}
      onChange={(e) => setFilter({ q: e.target.value || null })}
      style={{ flex: "1 1 260px", minWidth: 0 }}
    />
  );
  const type = (
    <Select
      allowClear
      placeholder="Mọi loại phiếu"
      aria-label="Loại phiếu"
      value={filters.type}
      onChange={(v?: MovementType) => setFilter({ type: v ?? null })}
      options={movementTypes.map((t) => ({ value: t, label: movementLabels[t] }))}
      style={mobile ? undefined : { width: 170 }}
    />
  );
  const material = (
    <MaterialSelect
      materials={materials}
      allowNone={false}
      ariaLabel="Nguyên liệu"
      placeholder="Mọi nguyên liệu"
      allowClear
      value={filters.materialId}
      onChange={(v) => setFilter({ material: v || null })}
      style={{ width: "100%" }}
    />
  );

  if (mobile) {
    const day = (key: "from" | "to", label: string) => (
      <DatePicker
        inputReadOnly
        aria-label={label}
        placeholder={label}
        format="DD/MM/YYYY"
        value={filters[key] ? dayjs(filters[key]) : null}
        onChange={(d) => {
          const v = d?.format("YYYY-MM-DD") ?? null;
          // Chỉ chọn một đầu thì lấy cùng ngày cho đầu kia
          const other = key === "from" ? "to" : "from";
          setFilter({ [key]: v, [other]: v ? (filters[other] ?? v) : null });
        }}
        style={{ flex: 1 }}
      />
    );
    return (
      <Flex gap={8} align="center" role="search" aria-label="Lọc phiếu kho">
        {search}
        <FilterButton active={active} onClick={() => setSheet(true)} />
        <FilterSheet open={sheet} onClose={() => setSheet(false)} title="Lọc phiếu kho" result={`${count} phiếu`} active={active} onClear={() => setFilter(clear)}>
          <FilterField label="Loại phiếu">{type}</FilterField>
          <FilterField label="Nguyên liệu">{material}</FilterField>
          <FilterField label="Ngày">
            <Flex gap={8}>
              {day("from", "Từ ngày")}
              {day("to", "Đến ngày")}
            </Flex>
          </FilterField>
        </FilterSheet>
      </Flex>
    );
  }

  return (
    <Flex gap={12} wrap role="search" aria-label="Lọc phiếu kho">
      {search}
      {type}
      <div style={{ width: 220 }}>{material}</div>
      <DatePicker.RangePicker
        aria-label="Khoảng ngày"
        format="DD/MM/YYYY"
        value={filters.from && filters.to ? [dayjs(filters.from), dayjs(filters.to)] : null}
        onChange={(r) => setFilter({ from: r?.[0]?.format("YYYY-MM-DD") ?? null, to: r?.[1]?.format("YYYY-MM-DD") ?? null })}
        style={{ width: 250 }}
      />
      {(active > 0 || filters.q) && <Button onClick={() => setFilter({ ...clear, q: null })}>Xóa bộ lọc</Button>}
    </Flex>
  );
}
