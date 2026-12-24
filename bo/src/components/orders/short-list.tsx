import { Typography } from "antd";
import { formatNumber } from "@/lib/format";
import type { shortages } from "@/lib/orders/materials";
import { unitLabel } from "@/lib/units";

// Nguyên liệu thiếu của đơn: cần bao nhiêu, còn bao nhiêu
export function ShortList({ items, note }: { items: ReturnType<typeof shortages>; note?: string }) {
  return (
    <>
      <ul style={{ margin: 0, paddingInlineStart: 20 }}>
        {items.map(({ m, need }) => (
          <li key={m.id}>
            {m.name}: cần {formatNumber(need)}, còn {formatNumber(m.stock)} {unitLabel[m.unit]}
          </li>
        ))}
      </ul>
      {note && <Typography.Text type="secondary">{note}</Typography.Text>}
    </>
  );
}
