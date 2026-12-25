import { CloseOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, DatePicker, Flex, Grid, Input, Select, Tag } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { FilterButton } from "@/components/filter-sheet";
import { OrderFilterSheet } from "@/components/orders/order-filter-sheet";
import { activeFilters, defaultOrderFilters, SORTS, type OrderFilters } from "@/lib/orders/filters";
import { paymentStateMeta, type PaymentState } from "@/lib/orders/labels";

type Props = { filters: OrderFilters; onChange: (f: OrderFilters) => void; count: number };

// Hàng lọc phụ dưới tab trạng thái: tìm kiếm, thanh toán, khoảng ngày đặt, sắp xếp.
// Điện thoại: ô tìm + nút Lọc (số bộ lọc đang bật) mở bảng lọc từ dưới lên — không chiếm 4 hàng màn hình
export function OrderToolbar({ filters, onChange, count }: Props) {
  const mobile = Grid.useBreakpoint().sm === false;
  const [sheet, setSheet] = useState(false);
  const set = (patch: Partial<OrderFilters>) => onChange({ ...filters, ...patch });
  const dirty = filters.q || filters.payment || filters.range || filters.late || filters.wholesale;
  const search = (
    <Input
      allowClear
      prefix={<SearchOutlined style={{ color: "#6b6b6b" }} />}
      placeholder={mobile ? "Mã đơn, tên khách, SĐT…" : "Mã đơn, mã vận đơn, tên khách hoặc SĐT…"}
      aria-label="Tìm đơn hàng"
      value={filters.q}
      onChange={(e) => set({ q: e.target.value })}
      style={{ flex: "1 1 260px", minWidth: 0 }}
    />
  );

  // Mở từ thẻ Đơn trễ hạn ở Tổng quan: nhãn bộ lọc, bấm × để xem lại mọi đơn
  const late = filters.late && (
    <Tag closable color="error" onClose={() => set({ late: undefined })} closeIcon={<CloseOutlined aria-label="Bỏ lọc trễ hạn" />} style={{ marginInlineEnd: 0, paddingBlock: 4 }}>
      Chỉ đơn trễ hạn
    </Tag>
  );

  if (mobile) {
    const n = activeFilters(filters);
    return (
      <Flex gap={8} align="center" wrap={!!late}>
        {late && <div style={{ flexBasis: "100%" }}>{late}</div>}
        {search}
        <FilterButton active={n} onClick={() => setSheet(true)} />
        <OrderFilterSheet open={sheet} onClose={() => setSheet(false)} filters={filters} onChange={onChange} count={count} />
      </Flex>
    );
  }

  return (
    <Flex wrap gap={12} align="center">
      {search}
      {late}
      <Select<PaymentState>
        allowClear
        placeholder="Thanh toán"
        aria-label="Lọc theo thanh toán"
        value={filters.payment}
        onChange={(payment) => set({ payment })}
        options={(Object.keys(paymentStateMeta) as PaymentState[]).map((k) => ({ value: k, label: paymentStateMeta[k].label }))}
        style={{ flex: "1 1 150px", maxWidth: 220 }}
      />
      <Button type={filters.wholesale ? "primary" : "default"} ghost={filters.wholesale} aria-pressed={!!filters.wholesale} onClick={() => set({ wholesale: !filters.wholesale || undefined })}>
        Đơn sỉ
      </Button>
      <DatePicker.RangePicker
        aria-label="Ngày đặt"
        placeholder={["Đặt từ ngày", "Đến ngày"]}
        format="DD/MM/YYYY"
        value={filters.range ? [dayjs(filters.range[0]), dayjs(filters.range[1])] : null}
        onChange={(v) => set({ range: v?.[0] && v[1] ? [v[0].format("YYYY-MM-DD"), v[1].format("YYYY-MM-DD")] : undefined })}
        presets={[
          { label: "Hôm nay", value: [dayjs(), dayjs()] },
          { label: "7 ngày qua", value: [dayjs().subtract(6, "day"), dayjs()] },
          { label: "Tháng này", value: [dayjs().startOf("month"), dayjs()] },
        ]}
        style={{ flex: "1 1 240px", maxWidth: 300 }}
      />
      <Select<OrderFilters["sort"]> aria-label="Sắp xếp" value={filters.sort} onChange={(sort) => set({ sort })} options={SORTS} style={{ flex: "1 1 150px", maxWidth: 220 }} />
      {dirty && (
        <Button type="link" onClick={() => onChange({ ...defaultOrderFilters, status: filters.status, sort: filters.sort })} style={{ paddingInline: 4 }}>
          Xóa bộ lọc
        </Button>
      )}
    </Flex>
  );
}
