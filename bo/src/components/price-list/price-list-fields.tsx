import { CheckOutlined } from "@ant-design/icons";
import type { ReactNode } from "react";

// Các ô riêng của hộp Xuất bảng giá (price-list-button.tsx), dùng như field của antd Form (value / onChange)

// Thẻ bật / tắt một phần của file: biểu tượng, tên, dòng phụ, dấu ✓ khi bật
export function SectionToggle({
  value,
  onChange,
  icon,
  title,
  hint,
  disabled,
}: {
  value?: boolean;
  onChange?: (v: boolean) => void;
  icon: ReactNode;
  title: string;
  hint: string;
  disabled?: boolean;
}) {
  const on = !!value && !disabled;
  return (
    <button type="button" role="checkbox" aria-checked={on} disabled={disabled} className={`pl-toggle${on ? " is-on" : ""}`} onClick={() => onChange?.(!value)}>
      <span className="pl-toggle-icon" aria-hidden>
        {icon}
      </span>
      <span className="pl-toggle-text">
        <span className="pl-toggle-title">{title}</span>
        <span className="pl-toggle-hint">{hint}</span>
      </span>
      <span className="pl-toggle-check" aria-hidden>
        {on && <CheckOutlined />}
      </span>
    </button>
  );
}

// Chọn nhanh một số % (bên cạnh ô nhập)
export function PercentPresets({ value, onChange, presets, label }: { value?: number; onChange?: (v: number) => void; presets: number[]; label: string }) {
  return (
    <div className="pl-presets" role="group" aria-label={label}>
      {presets.map((p) => (
        <button key={p} type="button" className={value === p ? "is-on" : undefined} aria-pressed={value === p} onClick={() => onChange?.(p)}>
          {p}%
        </button>
      ))}
    </div>
  );
}

// Chip chọn nhiều (nhóm nguyên liệu): chỉ hiện nhóm có dữ liệu
export function ChipGroup<T extends string>({
  value = [],
  onChange,
  options,
  label,
}: {
  value?: T[];
  onChange?: (v: T[]) => void;
  options: { value: T; label: string; count: number }[];
  label: string;
}) {
  return (
    <div className="pl-chips" role="group" aria-label={label}>
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            role="checkbox"
            aria-checked={on}
            className={on ? "is-on" : undefined}
            onClick={() => onChange?.(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
          >
            {on && <CheckOutlined aria-hidden />}
            {o.label}
            <span className="pl-chip-count">{o.count}</span>
          </button>
        );
      })}
    </div>
  );
}
