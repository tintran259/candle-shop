import { Button, DatePicker, Flex, Select } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { FilterField as Field, FilterSheet } from "@/components/filter-sheet";
import { activeFilters, defaultOrderFilters, SORTS, type OrderFilters } from "@/lib/orders/filters";
import { paymentStateMeta, type PaymentState } from "@/lib/orders/labels";

type Props = { open: boolean; onClose: () => void; filters: OrderFilters; onChange: (f: OrderFilters) => void; count: number };

const PRESETS: { label: string; range: () => [Dayjs, Dayjs] }[] = [
  { label: "Hôm nay", range: () => [dayjs(), dayjs()] },
  { label: "7 ngày qua", range: () => [dayjs().subtract(6, "day"), dayjs()] },
  { label: "Tháng này", range: () => [dayjs().startOf("month"), dayjs()] },
];
const ymd = (d: Dayjs) => d.format("YYYY-MM-DD");

// Điện thoại: bảng lọc trượt từ dưới lên (thanh toán, ngày đặt, sắp xếp). Đổi là lọc ngay, nút cuối báo số đơn khớp
export function OrderFilterSheet({ open, onClose, filters, onChange, count }: Props) {
  const set = (patch: Partial<OrderFilters>) => onChange({ ...filters, ...patch });
  const [from, to] = filters.range ?? [];
  const setRange = (a?: string, b?: string) => set({ range: a || b ? [a ?? b!, b ?? a!] : undefined });
  const preset = (p: (typeof PRESETS)[number]) => {
    const [a, b] = p.range();
    return filters.range?.[0] === ymd(a) && filters.range[1] === ymd(b);
  };

  return (
    <FilterSheet
      open={open}
      onClose={onClose}
      title="Lọc đơn hàng"
      result={`${count} đơn`}
      active={activeFilters(filters)}
      onClear={() => onChange({ ...defaultOrderFilters, status: filters.status, q: filters.q })}
    >
      <Field label="Thanh toán">
        <Select<PaymentState>
          allowClear
          placeholder="Tất cả"
          aria-label="Lọc theo thanh toán"
          value={filters.payment}
          onChange={(payment) => set({ payment })}
          options={(Object.keys(paymentStateMeta) as PaymentState[]).map((k) => ({ value: k, label: paymentStateMeta[k].label }))}
        />
      </Field>
      <Field label="Loại đơn">
        <Button type={filters.wholesale ? "primary" : "default"} ghost={filters.wholesale} aria-pressed={!!filters.wholesale} onClick={() => set({ wholesale: !filters.wholesale || undefined })}>
          Chỉ đơn sỉ
        </Button>
      </Field>
      <Field label="Ngày đặt">
        <Flex gap={8} wrap>
          {PRESETS.map((p) => (
            <Button key={p.label} type={preset(p) ? "primary" : "default"} ghost={preset(p)} onClick={() => set({ range: p.range().map(ymd) as [string, string] })} style={{ flex: "1 1 0" }}>
              {p.label}
            </Button>
          ))}
        </Flex>
        <Flex gap={8}>
          <DatePicker
            inputReadOnly
            aria-label="Đặt từ ngày"
            placeholder="Từ ngày"
            format="DD/MM/YYYY"
            value={from ? dayjs(from) : null}
            onChange={(d) => setRange(d ? ymd(d) : undefined, d ? to : undefined)}
            style={{ flex: 1 }}
          />
          <DatePicker
            inputReadOnly
            aria-label="Đặt đến ngày"
            placeholder="Đến ngày"
            format="DD/MM/YYYY"
            value={to ? dayjs(to) : null}
            onChange={(d) => setRange(d ? from : undefined, d ? ymd(d) : undefined)}
            style={{ flex: 1 }}
          />
        </Flex>
      </Field>
      <Field label="Sắp xếp">
        <Select<OrderFilters["sort"]> aria-label="Sắp xếp" value={filters.sort} onChange={(sort) => set({ sort })} options={SORTS} />
      </Field>
    </FilterSheet>
  );
}
