import { Button, Flex, Input, InputNumber, Typography } from "antd";
import { memo, useMemo } from "react";
import { CostCheck, SuggestButton } from "@/components/pricing/margin";
import { useSettings } from "@/hooks/use-settings";
import { needsCost } from "@/lib/costs";
import { describeFormula, formulaRecipe, type Formula } from "@/lib/formula";
import { formatNumber } from "@/lib/format";
import { goneMaterial, type MaterialMap } from "@/lib/inventory/stock";
import { maxJars } from "@/lib/orders/materials";
import { needsReview, priceCheck, suggestPrice } from "@/lib/pricing";
import { unitLabel } from "@/lib/units";

type Props = {
  // Công thức hoãn (useDeferredValue) — phần này vẽ ở mức ưu tiên thấp
  formula: Formula;
  map: MaterialMap;
  note?: string;
  onNote: (v: string | undefined) => void;
  price: number | null;
  onPrice: (v: number | null) => void;
  tried: boolean;
};

// Cột phải popup Nến theo yêu cầu: mô tả gửi xưởng, giá 1 cây so với vốn, nguyên liệu trừ Kho, số cây Kho đủ làm
export const CustomCandleSummary = memo(function CustomCandleSummary({ formula, map, note, onNote, price, onPrice, tried }: Props) {
  const { settings } = useSettings();
  const auto = useMemo(() => describeFormula(formula, map), [formula, map]);
  const recipe = useMemo(() => formulaRecipe(formula), [formula]);
  const { cost, jars } = useMemo(() => {
    const needs = new Map(recipe.map((r) => [r.materialId, r.quantity]));
    return { cost: needsCost(needs, map), jars: maxJars(needs, map) };
  }, [recipe, map]);
  const check = priceCheck(price ?? 0, cost.cost, cost.missing);
  return (
    <aside className="cfg-summary" aria-label="Tóm tắt nến theo yêu cầu">
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        Mô tả gửi xưởng
      </Typography.Text>
      <Input.TextArea
        value={note ?? auto}
        onChange={(e) => onNote(e.target.value)}
        autoSize={{ minRows: 2, maxRows: 5 }}
        maxLength={500}
        aria-label="Mô tả gửi xưởng"
        style={{ margin: "2px 0 4px" }}
      />
      {note !== undefined && note !== auto && (
        <Button type="link" size="small" style={{ padding: 0, height: "auto" }} onClick={() => onNote(undefined)}>
          Dùng mô tả theo công thức
        </Button>
      )}

      <Typography.Text strong style={{ display: "block", marginTop: 12 }}>
        Giá 1 cây
      </Typography.Text>
      <InputNumber<number>
        min={0}
        step={5000}
        precision={0}
        suffix="₫"
        value={price}
        onChange={(v) => onPrice(v)}
        formatter={(v) => (v || v === 0 ? formatNumber(Number(v)) : "")}
        parser={(v) => Number((v ?? "").replace(/\D/g, ""))}
        aria-label="Giá 1 cây"
        status={tried && price === null ? "error" : undefined}
        style={{ width: "100%", margin: "4px 0 6px" }}
      />
      {recipe.length > 0 && (
        <div role="group" aria-label="Giá vốn 1 cây">
          <CostCheck c={check} min={settings.minMargin} inline status={price === null ? <Typography.Text type="secondary">Chưa đặt giá</Typography.Text> : undefined}>
            {cost.cost > 0 && (price === null || needsReview(check, settings.minMargin)) && (
              <SuggestButton value={suggestPrice(cost.cost, settings)} current={price ?? 0} label="Gợi ý giá 1 cây" onApply={onPrice} />
            )}
          </CostCheck>
        </div>
      )}

      <Typography.Text type="secondary" style={{ display: "block", fontSize: 12, marginTop: 16 }}>
        Nguyên liệu cho 1 cây (trừ Kho) · cần / dùng được
      </Typography.Text>
      {recipe.length ? (
        <Flex vertical gap={4} style={{ marginTop: 4 }} role="list">
          {recipe.map((r) => {
            const m = map.get(r.materialId);
            return (
              <Flex key={r.materialId} role="listitem" justify="space-between" gap={8} style={{ fontSize: 13 }}>
                <span className="text-ellipsis">{m?.name ?? goneMaterial(r.materialId)}</span>
                <Typography.Text type={m?.tracked && m.stock < r.quantity ? "danger" : "secondary"} className="tabular" style={{ fontSize: 13, whiteSpace: "nowrap" }}>
                  {formatNumber(r.quantity)} / {m?.tracked ? formatNumber(Math.max(0, m.stock)) : "—"} {m ? unitLabel[m.unit] : ""}
                </Typography.Text>
              </Flex>
            );
          })}
        </Flex>
      ) : (
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          Chưa chọn nguyên liệu.
        </Typography.Text>
      )}
      <div className="cfg-jars" data-tone={jars === 0 ? "out" : jars <= 5 ? "low" : "ok"} role="status">
        {!recipe.length || jars === Infinity ? "Không giới hạn số cây" : jars === 0 ? "Kho không đủ làm cây nào" : `Kho đủ làm ${formatNumber(jars)} cây`}
      </div>
    </aside>
  );
});
