import { Flex, Select, Tag, Typography } from "antd";
import { memo, useMemo, type CSSProperties } from "react";
import { unitLabel } from "@/lib/units";
import { formatNumber } from "@/lib/format";
import { fold } from "@/lib/search";
import { useInventory } from "@/hooks/use-inventory";
import { categoryLabels, goneMaterial, levelMeta, materialLevel } from "@/lib/inventory/stock";
import { materialCategories, type Material } from "@/lib/inventory/types";

type Props = {
  value?: string;
  onChange?: (v: string) => void;
  materials: Material[];
  id?: string;
  ariaLabel?: string;
  style?: CSSProperties;
  // Ô lọc: có chữ gợi ý và nút xóa để quay về "tất cả"
  placeholder?: string;
  allowClear?: boolean;
};

type Option = { value: string; label: string; search: string; material: Material };

// Số tồn + mức (sắp hết / hết) cạnh tên — chỉ vẽ khi mở danh sách
function OptionRow({ m }: { m: Material }) {
  const level = materialLevel(m);
  return (
    <Flex justify="space-between" gap={8} align="center">
      <span className="text-ellipsis">{m.name}</span>
      <Flex gap={6} align="center" style={{ flexShrink: 0 }}>
        {m.tracked && (
          <Typography.Text type="secondary" className="tabular" style={{ fontSize: 12 }}>
            {formatNumber(m.stock)} {unitLabel[m.unit]}
          </Typography.Text>
        )}
        {level !== "ok" && (
          <Tag color={levelMeta[level].color} style={{ marginInlineEnd: 0, fontSize: 11, lineHeight: "18px" }}>
            {levelMeta[level].label}
          </Tag>
        )}
      </Flex>
    </Flex>
  );
}

// Tìm không phân biệt dấu: "sap dau" hay "sáp đậu" đều ra "Sáp đậu nành"
const filterOption = (input: string, option?: object) => fold((option as Partial<Option> | undefined)?.search ?? "").includes(fold(input.trim()));

// Chọn nguyên liệu trong Kho, gom theo loại, hiện luôn số tồn để admin chọn đúng.
// Danh sách lựa chọn chỉ dựng lại khi Kho đổi (form công thức vẽ lại theo từng phím gõ)
export const MaterialSelect = memo(function MaterialSelect({ value, onChange, materials, id, ariaLabel, style, placeholder, allowClear }: Props) {
  const options = useMemo(
    () =>
      materialCategories
        .map((c) => ({
          label: categoryLabels[c],
          options: materials.filter((m) => m.category === c).map((m): Option => ({ value: m.id, label: m.name, search: `${m.name} ${m.sku ?? ""} ${m.id}`, material: m })),
        }))
        .filter((g) => g.options.length),
    [materials],
  );
  // Công thức cũ trỏ tới nguyên liệu không có trong danh sách (đã xóa / thôi theo dõi tồn): hiện chữ thay vì mã
  const all = useInventory().materials;
  const lost = !!value && !materials.some((m) => m.id === value);
  const shown = lost ? [{ value, label: all.find((m) => m.id === value)?.name ?? goneMaterial(value), search: value, disabled: true }, ...options] : options;
  return (
    <Select<string>
      id={id}
      aria-label={ariaLabel}
      style={style}
      showSearch
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      allowClear={allowClear}
      filterOption={filterOption}
      // Ô hẹp (điện thoại, cạnh ô Lượng): danh sách vẫn rộng tối thiểu 320px để đọc được tên + số tồn
      popupMatchSelectWidth={320}
      options={shown}
      optionRender={(o) => {
        const m = (o.data as Partial<Option>).material;
        return m ? <OptionRow m={m} /> : o.label;
      }}
    />
  );
});
