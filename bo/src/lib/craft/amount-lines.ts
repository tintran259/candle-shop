import { unitLabel } from "@/lib/craft/groups";
import { findOption, materialLines, selectedSize, stepAmounts, type CraftSelection, type StepSelection } from "@/lib/craft/selection";
import { amountBasis } from "@/lib/craft/steps";
import type { CraftConfig, CraftStep } from "@/lib/craft/types";
import type { MaterialMap } from "@/lib/inventory/stock";

// Dòng "Lượng cho 1 hũ" của một bước: nguyên liệu theo dõi tồn trong Kho (trừ Kho theo lượng này) + lựa chọn tính giá theo lượng
// (sáp, màu, hương: giá theo g / ml) dù chưa gắn Kho — giá vẫn tính theo lượng nên phải nhập được. unit: đơn vị nguyên liệu, chưa gắn Kho thì theo bước
export function amountLines(step: CraftStep, config: CraftConfig, selection: CraftSelection, map: MaterialMap) {
  const sel = selection[step.id];
  if (!sel || sel.kind === "vessel") return [];
  const lines = materialLines(config, selection, map)
    .filter((l) => l.stepId === step.id)
    .map((l) => ({ optionId: l.optionId, name: l.name, amount: l.amount, fallback: l.fallback, unit: unitLabel[map.get(l.materialId)!.unit] }));
  const basis = amountBasis(step);
  if (!basis) return lines;
  // Lượng mặc định (khi chưa điền) theo cỡ hũ và tỉ lệ của bước
  const defaults = stepAmounts(step, { ...sel, amounts: undefined } as StepSelection, selectedSize(config, selection)?.grams ?? 0);
  for (const [optionId, fallback] of defaults) {
    const o = findOption(step, optionId);
    // Mục không tính tiền theo lượng ("Không mùi", "Đã gồm") thì không có ô
    if (!o || !o.unitPrice || lines.some((l) => l.optionId === optionId)) continue;
    lines.push({ optionId, name: o.name.vi, amount: sel.amounts?.[optionId], fallback: Math.round(fallback * 10) / 10, unit: basis.unit });
  }
  return lines;
}
