// Danh mục con của danh mục cha đang chọn — điều hướng cấp hai ngay dưới hàng tab: tên cha (nhãn nhỏ) + các con bằng chữ thường (sans, không viết hoa),
// mục đang chọn màu rượu vang có gạch chân mảnh. "Tất cả" = cả danh mục cha (docs/pages/categories.md#danh-mục-con)
import { cx } from "@/components/ui/primitives";

type Item = { id: string; name: string; count: number };

export function SubcategoryNav({ label, parent, items, active, onSelect }: { label: string; parent: string; items: Item[]; active: string; onSelect: (id: string) => void }) {
  return (
    <nav aria-label={label} className="flex flex-col gap-1 py-3 md:flex-row md:items-center md:gap-8">
      <p className="flex shrink-0 items-center gap-3 text-[10px] tracking-[0.18em] text-muted uppercase" aria-hidden="true">
        {parent}
        <span className="h-px w-6 bg-rule" />
      </p>
      <ul className="flex flex-wrap gap-x-6 gap-y-1">
        {items.map((c) => {
          const on = active === c.id;
          return (
            <li key={c.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onSelect(c.id)}
                className={cx("group inline-flex min-h-11 items-center text-[13px] transition-colors duration-300", on ? "text-wine" : "text-muted hover:text-ink")}
              >
                <span
                  className={cx(
                    "relative py-1",
                    "after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:bg-wine after:transition-transform after:duration-500",
                    on ? "after:scale-x-100" : "after:scale-x-0 group-hover:after:scale-x-100",
                  )}
                >
                  {c.name} <span className="text-muted tabular-nums">({c.count})</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
