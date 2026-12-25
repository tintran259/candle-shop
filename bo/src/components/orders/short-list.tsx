import { Typography } from "antd";
import { formatNumber } from "@/lib/format";
import type { shortages } from "@/lib/orders/materials";
import { roundQty, unitLabel } from "@/lib/units";

// Nguyên liệu thiếu của đơn: thiếu, cần, còn bao nhiêu
export function ShortList({ items, note }: { items: ReturnType<typeof shortages>; note?: string }) {
  return (
    <>
      <ul style={{ margin: 0, paddingInlineStart: 20 }}>
        {items.map(({ m, need }) => (
          <li key={m.id}>
            {m.name}: thiếu {formatNumber(roundQty(need - m.stock))} {unitLabel[m.unit]} (cần {formatNumber(need)}, còn {formatNumber(m.stock)})
          </li>
        ))}
      </ul>
      {note && <Typography.Text type="secondary">{note}</Typography.Text>}
    </>
  );
}
