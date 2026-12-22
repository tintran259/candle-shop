import { SearchOutlined } from "@ant-design/icons";
import { Button, Flex, Grid, Input, Segmented, Select } from "antd";
import { useState } from "react";
import { FilterButton, FilterField, FilterSheet } from "@/components/filter-sheet";
import { defaultCustomerFilters, sortOptions, type CustomerFilters } from "@/lib/customers/filters";
import { segmentMeta, segmentOrder } from "@/lib/customers/stats";

type Props = {
  filters: CustomerFilters;
  onChange: (f: CustomerFilters) => void;
  count: (s: CustomerFilters["segment"]) => number;
  tags: string[];
  // Số khách khớp bộ lọc (nút cuối bảng lọc trên điện thoại)
  total: number;
};

// Hàng 1: nhóm khách. Hàng 2: tìm + lọc tài khoản/nhãn + sắp xếp.
// Điện thoại: nhóm khách cuộn ngang, rồi ô tìm + nút Lọc (loại khách, nhãn, sắp xếp trong bảng lọc từ dưới lên)
export function CustomerToolbar({ filters, onChange, count, tags, total }: Props) {
  const mobile = Grid.useBreakpoint().sm === false;
  const [sheet, setSheet] = useState(false);
  const segments: CustomerFilters["segment"][] = ["all", ...segmentOrder, "blocked"];
  const label = (s: CustomerFilters["segment"]) => (s === "all" ? "Tất cả" : s === "blocked" ? "Đã chặn" : segmentMeta[s].label);
  const dirty = filters.q || filters.account !== "all" || filters.tag;

  const active = [filters.account !== "all", filters.tag, filters.sort !== defaultCustomerFilters.sort].filter(Boolean).length;
  const segmented = (
    <Segmented<CustomerFilters["segment"]>
      value={filters.segment}
      onChange={(segment) => onChange({ ...filters, segment })}
      aria-label="Nhóm khách"
      options={segments.map((s) => ({ value: s, label: `${label(s)} · ${count(s)}` }))}
      style={{ maxWidth: "100%", overflowX: "auto", width: "fit-content" }}
    />
  );
  const search = (
    <Input
      allowClear
      prefix={<SearchOutlined style={{ color: "#6b6b6b" }} />}
      placeholder="Tên, email hoặc số điện thoại…"
      aria-label="Tìm khách hàng"
      value={filters.q}
      onChange={(e) => onChange({ ...filters, q: e.target.value })}
      style={{ flex: "1 1 260px", minWidth: 0 }}
    />
  );
  const account = (
    <Select<CustomerFilters["account"]>
      aria-label="Loại tài khoản"
      value={filters.account}
      onChange={(account) => onChange({ ...filters, account })}
      options={[
        { value: "all", label: "Mọi loại khách" },
        { value: "account", label: "Có tài khoản" },
        { value: "guest", label: "Vãng lai" },
      ]}
      style={mobile ? undefined : { flex: "0 1 160px", minWidth: 140 }}
    />
  );
  const tag = (
    <Select<string>
      aria-label="Nhãn"
      allowClear
      placeholder={mobile ? "Mọi nhãn" : "Nhãn"}
      value={filters.tag}
      onChange={(tag) => onChange({ ...filters, tag })}
      options={tags.map((t) => ({ value: t, label: t }))}
      style={mobile ? undefined : { flex: "0 1 170px", minWidth: 130 }}
    />
  );
  const sort = (
    <Select<CustomerFilters["sort"]>
      aria-label="Sắp xếp"
      value={filters.sort}
      onChange={(sort) => onChange({ ...filters, sort })}
      options={sortOptions}
      style={mobile ? undefined : { flex: "0 1 160px", minWidth: 140 }}
    />
  );

  if (mobile)
    return (
      <Flex vertical gap={10}>
        {segmented}
        <Flex gap={8} align="center">
          {search}
          <FilterButton active={active} onClick={() => setSheet(true)} />
        </Flex>
        <FilterSheet
          open={sheet}
          onClose={() => setSheet(false)}
          title="Lọc khách hàng"
          result={`${total} khách`}
          active={active}
          onClear={() => onChange({ ...filters, account: defaultCustomerFilters.account, tag: undefined, sort: defaultCustomerFilters.sort })}
        >
          <FilterField label="Loại khách">{account}</FilterField>
          <FilterField label="Nhãn">{tag}</FilterField>
          <FilterField label="Sắp xếp">{sort}</FilterField>
        </FilterSheet>
      </Flex>
    );

  return (
    <Flex vertical gap={12}>
      {segmented}
      <Flex wrap gap={12} align="center">
        {search}
        {account}
        {tag}
        {sort}
        {dirty && (
          <Button type="link" onClick={() => onChange({ ...defaultCustomerFilters, segment: filters.segment, sort: filters.sort })} style={{ paddingInline: 4 }}>
            Xóa lọc
          </Button>
        )}
      </Flex>
    </Flex>
  );
}
