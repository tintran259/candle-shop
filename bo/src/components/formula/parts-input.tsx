import { Flex, InputNumber, Typography } from "antd";
import { partsTotal, type FormulaPart } from "@/lib/formula";
import { formatNumber } from "@/lib/format";
import { goneMaterial, type MaterialMap } from "@/lib/inventory/stock";

type Props = { parts: FormulaPart[]; map: MaterialMap; total: number; unit: string; onChange: (v: FormulaPart[]) => void };

// % từng loại khi chọn nhiều (sáp, tinh dầu): mặc định chia đều, sửa được; hiện lượng tương ứng. Tổng khác 100% thì chia theo tỉ lệ
export function PartsInput({ parts, map, total, unit, onChange }: Props) {
  if (parts.length < 2) return null;
  const sum = partsTotal(parts);
  const set = (i: number, percent: number) => {
    const next = parts.map((p, j) => (j === i ? { ...p, percent } : p));
    // Hai loại: sửa một bên thì bên kia tự bù cho đủ 100%
    if (parts.length === 2) next[1 - i] = { ...next[1 - i], percent: Math.max(0, Math.round((100 - percent) * 10) / 10) };
    onChange(next);
  };
  return (
    <Flex vertical gap={6} className="formula-parts">
      {parts.map((p, i) => {
        const name = map.get(p.materialId)?.name ?? goneMaterial(p.materialId);
        return (
          <Flex key={p.materialId} gap={8} align="center" justify="space-between">
            <span className="text-ellipsis" style={{ flex: 1, fontSize: 13 }}>
              {name}
            </span>
            <Typography.Text type="secondary" className="tabular" style={{ fontSize: 13, whiteSpace: "nowrap" }}>
              {sum > 0 ? formatNumber(Math.round(((total * p.percent) / sum) * 10) / 10) : 0} {unit}
            </Typography.Text>
            <InputNumber min={0} max={100} precision={1} suffix="%" value={p.percent} onChange={(v) => set(i, v ?? 0)} aria-label={`% ${name}`} style={{ width: 100 }} />
          </Flex>
        );
      })}
      {sum !== 100 && (
        <Typography.Text type="warning" style={{ fontSize: 12 }}>
          Tổng {formatNumber(sum)}% — lượng chia theo tỉ lệ.
        </Typography.Text>
      )}
    </Flex>
  );
}
