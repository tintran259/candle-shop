import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Flex, InputNumber, Select, Typography } from "antd";
import { memo, useCallback, useMemo, type ReactNode } from "react";
import { PartsInput } from "@/components/formula/parts-input";
import { MaterialSelect } from "@/components/inventory/material-select";
import { evenParts, jarFill, scentAmount, type Formula, type FormulaPart } from "@/lib/formula";
import { formatNumber } from "@/lib/format";
import type { MaterialMap } from "@/lib/inventory/stock";
import type { Material } from "@/lib/inventory/types";
import { qtyMin, qtyPrecision, unitLabel } from "@/lib/units";

// Sửa công thức theo bản mới nhất (hàm cố định — các phần dưới chỉ vẽ lại khi dữ liệu của chính phần đó đổi)
export type FormulaUpdate = (fn: (f: Formula) => Partial<Formula>) => void;

function Row({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <Flex vertical gap={6} className="formula-row">
      <Typography.Text strong>{label}</Typography.Text>
      {children}
      {hint && (
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          {hint}
        </Typography.Text>
      )}
    </Flex>
  );
}

// Chọn nhiều nguyên liệu cùng loại (sáp, tinh dầu), hiện số tồn cạnh tên
const MultiSelect = memo(function MultiSelect({ list, value, onChange, label }: { list: Material[]; value: FormulaPart[]; onChange: (v: FormulaPart[]) => void; label: string }) {
  const options = useMemo(() => list.map((m) => ({ value: m.id, label: m.name, stock: m.tracked ? `${formatNumber(m.stock)} ${unitLabel[m.unit]}` : "" })), [list]);
  return (
    <Select
      mode="multiple"
      aria-label={label}
      placeholder={`Chọn ${label.toLowerCase()} trong Kho`}
      value={value.map((p) => p.materialId)}
      onChange={(ids: string[]) => onChange(evenParts(ids, value))}
      optionFilterProp="label"
      options={options}
      optionRender={(o) => (
        <Flex justify="space-between" gap={8}>
          <span>{o.label}</span>
          <Typography.Text type="secondary" className="tabular" style={{ fontSize: 12 }}>
            {o.data.stock}
          </Typography.Text>
        </Flex>
      )}
      style={{ width: "100%" }}
    />
  );
});

export const JarRow = memo(function JarRow({ jars, jar, map, update }: { jars: Material[]; jar?: Material; map: MaterialMap; update: FormulaUpdate }) {
  // Đổi hũ: lượng sáp theo hũ mới, trừ khi đã sửa tay khác lượng của hũ cũ
  const pick = (id?: string) =>
    update((f) => {
      const old = f.jarId ? map.get(f.jarId) : undefined;
      return { jarId: id || undefined, wax: !f.wax || f.wax === jarFill(old) ? jarFill(id ? map.get(id) : undefined) : f.wax };
    });
  return (
    <Row label="Hũ" hint={jar && [`${jar.capacity}ml`, `đổ ${jarFill(jar)} g sáp`, jar.burnHours && `cháy ~${jar.burnHours} giờ`].filter(Boolean).join(" · ")}>
      <MaterialSelect materials={jars} value={jar?.id} onChange={pick} allowClear placeholder="Chọn hũ trong Kho" ariaLabel="Hũ" style={{ width: "100%" }} />
    </Row>
  );
});

type PartsRowProps = { list: Material[]; parts: FormulaPart[]; map: MaterialMap; update: FormulaUpdate };

export const WaxRow = memo(function WaxRow({ list, parts, wax, map, update }: PartsRowProps & { wax: number }) {
  const setParts = useCallback((v: FormulaPart[]) => update(() => ({ waxes: v })), [update]);
  return (
    <Row label="Sáp" hint={parts.length > 1 ? "Chia theo % từng loại sáp." : undefined}>
      <Flex gap={8} wrap>
        <div style={{ flex: "1 1 220px", minWidth: 0 }}>
          <MultiSelect list={list} value={parts} onChange={setParts} label="Loại sáp" />
        </div>
        <div className="formula-amount">
          <span className="formula-amount-label" aria-hidden>
            Gram sáp cho 1 cây
          </span>
          <InputNumber min={0} precision={1} suffix="g" value={wax || null} onChange={(v) => update(() => ({ wax: v ?? 0 }))} aria-label="Gram sáp" placeholder="Gram sáp" style={{ width: 130 }} />
        </div>
      </Flex>
      <PartsInput parts={parts} map={map} total={wax} unit="g" onChange={setParts} />
    </Row>
  );
});

export const ScentRow = memo(function ScentRow({ list, parts, wax, load, map, update }: PartsRowProps & { wax: number; load: number }) {
  const setParts = useCallback((v: FormulaPart[]) => update(() => ({ scents: v })), [update]);
  const ml = scentAmount({ wax, load });
  return (
    <Row label="Tinh dầu" hint={parts.length > 0 && wax > 0 ? `${formatNumber(ml)} ml tinh dầu cho ${formatNumber(wax)} g sáp.` : undefined}>
      <Flex gap={8} wrap>
        <div style={{ flex: "1 1 220px", minWidth: 0 }}>
          <MultiSelect list={list} value={parts} onChange={setParts} label="Tinh dầu" />
        </div>
        <div className="formula-amount">
          <span className="formula-amount-label" aria-hidden>
            Tỉ lệ theo gram sáp
          </span>
          <InputNumber
            min={0}
            max={30}
            precision={1}
            suffix="%"
            value={Math.round(load * 1000) / 10}
            onChange={(v) => update(() => ({ load: (v ?? 0) / 100 }))}
            aria-label="Tỉ lệ tinh dầu"
            style={{ width: 130 }}
          />
        </div>
      </Flex>
      <PartsInput parts={parts} map={map} total={ml} unit="ml" onChange={setParts} />
    </Row>
  );
});

// lists[i]: nguyên liệu chọn được ở dòng i (bỏ hũ đang chọn và nguyên liệu đã có ở dòng khác)
export const ExtrasRow = memo(function ExtrasRow({ extras, lists, map, update }: { extras: Formula["extras"]; lists: Material[][]; map: MaterialMap; update: FormulaUpdate }) {
  const setExtra = (i: number, patch: Partial<Formula["extras"][number]>) => update((f) => ({ extras: f.extras.map((e, j) => (j === i ? { ...e, ...patch } : e)) }));
  return (
    <Row label="Nguyên liệu khác" hint={extras.length ? undefined : "Bấc, nắp, màu, trang trí, bao bì… — lượng cho 1 cây."}>
      {extras.map((e, i) => {
        const unit = map.get(e.materialId)?.unit;
        return (
          <Flex key={i} gap={8} align="center">
            <div style={{ flex: 1, minWidth: 0 }}>
              <MaterialSelect
                materials={lists[i] ?? []}
                value={e.materialId || undefined}
                onChange={(v) => setExtra(i, { materialId: v })}
                placeholder="Chọn nguyên liệu"
                ariaLabel={`Nguyên liệu khác dòng ${i + 1}`}
                style={{ width: "100%" }}
              />
            </div>
            <InputNumber
              min={qtyMin(unit)}
              precision={qtyPrecision(unit)}
              suffix={unit && unitLabel[unit]}
              value={e.quantity || null}
              onChange={(v) => setExtra(i, { quantity: v ?? 0 })}
              aria-label={`Lượng dòng ${i + 1}`}
              style={{ width: 110 }}
            />
            <Button type="text" icon={<DeleteOutlined />} aria-label={`Xóa dòng ${i + 1}`} onClick={() => update((f) => ({ extras: f.extras.filter((_, j) => j !== i) }))} />
          </Flex>
        );
      })}
      <Button icon={<PlusOutlined />} onClick={() => update((f) => ({ extras: [...f.extras, { materialId: "", quantity: 1 }] }))} style={{ alignSelf: "flex-start" }}>
        Thêm nguyên liệu
      </Button>
    </Row>
  );
});
