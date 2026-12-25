import { WarningOutlined } from "@ant-design/icons";
import { Flex, Form, Typography } from "antd";
import { memo, useDeferredValue, useMemo } from "react";
import { CostCheck, SuggestButton } from "@/components/pricing/margin";
import { FormSection } from "@/components/form/form-section";
import { useInventory } from "@/hooks/use-inventory";
import { useSettings } from "@/hooks/use-settings";
import { useStockHold } from "@/hooks/use-stock-hold";
import { needsCost } from "@/lib/costs";
import { depositCheck, depositLoss, needsReview, priceCheck, suggestFullPrice } from "@/lib/pricing";
import { describeFormula, emptyFormula, formulaRecipe, jarFill, type Formula } from "@/lib/formula";
import { maxJars } from "@/lib/orders/materials";
import { unitLabel } from "@/lib/units";
import { formatMoney, formatNumber } from "@/lib/format";
import { goneMaterial, toMap } from "@/lib/inventory/stock";
import { defaultShippingFee } from "@/lib/settings/types";

// Tóm tắt công thức và kiểm tra giá bán trong form sản phẩm: mô tả, giá vốn, nguyên liệu trừ Kho, số cây Kho đủ làm
// Tính lại ở mức ưu tiên thấp (useDeferredValue): gõ trong phần Công thức không phải chờ tóm tắt / kiểm tra giá vẽ xong
const EMPTY = emptyFormula();
const useFormula = () => useDeferredValue(Form.useWatch("formula", Form.useFormInstance()) as Formula | undefined) ?? EMPTY;

// Lượt vẽ gấp (công thức hoãn còn giá trị cũ) chỉ chạy phần vỏ, phần nội dung nhớ theo công thức
export function BuildSummary() {
  return <BuildSummaryView formula={useFormula()} />;
}

const BuildSummaryView = memo(function BuildSummaryView({ formula }: { formula: Formula }) {
  const { materials } = useInventory();
  const map = useMemo(() => toMap(materials), [materials]);
  const recipe = formulaRecipe(formula);
  const jar = formula.jarId ? map.get(formula.jarId) : undefined;
  const needs = new Map(recipe.map((r) => [r.materialId, r.quantity]));
  const cost = needsCost(needs, map);
  // Số cây làm được và số cạnh từng nguyên liệu theo phần Dùng được (tồn − đơn Đã thanh toán đang giữ), như khi tạo đơn
  const { available, held } = useStockHold();
  const n = maxJars(needs, available);
  return (
    <FormSection title="Tóm tắt nguyên liệu" description="Theo giá nhập bình quân và số tồn trong Kho.">
      <Flex vertical gap={8} role="group" aria-label="Tóm tắt nguyên liệu">
        <Typography.Text style={{ fontSize: 13 }}>{describeFormula(formula, map) || "Chưa chọn gì."}</Typography.Text>
        {jar && (
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            Hũ {jar.capacity}ml, {formula.wax || jarFill(jar)} g sáp
            {jar.burnHours ? `, cháy ~${jar.burnHours} giờ` : ""}
          </Typography.Text>
        )}
        <Flex justify="space-between" gap={8}>
          <Typography.Text type="secondary">Giá vốn nguyên liệu</Typography.Text>
          <Typography.Text className="tabular">{formatMoney(cost.cost)}</Typography.Text>
        </Flex>
        {cost.missing.length > 0 && (
          <Typography.Text type="warning" style={{ fontSize: 12 }}>
            Chưa có giá nhập: {cost.missing.map((m) => m.name).join(", ")}
          </Typography.Text>
        )}
        <Typography.Text type="secondary" style={{ fontSize: 12, marginTop: 4 }}>
          Nguyên liệu cho 1 cây (trừ Kho) · cần / dùng được
        </Typography.Text>
        {recipe.length ? (
          <Flex vertical gap={4} role="list" aria-label="Công thức 1 cây">
            {recipe.map((r) => {
              const m = map.get(r.materialId);
              const free = available.get(r.materialId)?.stock ?? 0;
              const hold = held.get(r.materialId) ?? 0;
              return (
                <Flex key={r.materialId} role="listitem" justify="space-between" gap={8} style={{ fontSize: 13 }}>
                  <span className="text-ellipsis">{m?.name ?? goneMaterial(r.materialId)}</span>
                  <Typography.Text
                    type={m && free < r.quantity ? "danger" : "secondary"}
                    className="tabular"
                    style={{ fontSize: 13, whiteSpace: "nowrap" }}
                    title={hold ? `Tồn ${formatNumber(m?.stock ?? 0)} · đơn đang giữ ${formatNumber(hold)}` : undefined}
                  >
                    {formatNumber(r.quantity)} / {formatNumber(Math.max(0, free))} {m ? unitLabel[m.unit] : ""}
                    {hold > 0 && ` (giữ ${formatNumber(hold)})`}
                  </Typography.Text>
                </Flex>
              );
            })}
          </Flex>
        ) : (
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            Chưa có nguyên liệu theo dõi tồn.
          </Typography.Text>
        )}
        <div className="cfg-jars" data-tone={n === 0 ? "out" : n <= 5 ? "low" : "ok"} role="status">
          {!recipe.length || n === Infinity ? "Không giới hạn số cây" : n === 0 ? "Kho không đủ làm cây nào" : `Kho đủ làm ${formatNumber(n)} cây`}
        </div>
      </Flex>
    </FormSection>
  );
});

// Dưới ô giá: giá thực bán (giá giảm nếu có) so với giá vốn, gợi ý giá theo hệ số và lãi tối thiểu
export function PriceCheckLine() {
  const form = Form.useFormInstance();
  const price = (Form.useWatch("price", form) as number | undefined) ?? 0;
  const salePrice = Form.useWatch("salePrice", form) as number | null | undefined;
  return <PriceCheckView formula={useFormula()} price={price} salePrice={salePrice} />;
}

const PriceCheckView = memo(function PriceCheckView({ formula, price, salePrice }: { formula: Formula; price: number; salePrice?: number | null }) {
  const form = Form.useFormInstance();
  const { materials } = useInventory();
  const { settings } = useSettings();
  const map = useMemo(() => toMap(materials), [materials]);
  const recipe = formulaRecipe(formula);
  if (!recipe.length) return null;
  const cost = needsCost(new Map(recipe.map((r) => [r.materialId, r.quantity])), map);
  const sell = salePrice || price;
  const check = priceCheck(sell, cost.cost, cost.missing);
  // Khách chỉ cọc rồi không nhận hàng: cọc phải bù được nguyên liệu và phí giao phương thức mặc định (Cài đặt › Phí vận chuyển)
  const pricing = { ...settings, shipping: defaultShippingFee(settings) };
  const deposit = depositCheck(sell, cost.cost, pricing);
  const loss = cost.cost > 0 && sell > 0 && depositLoss(deposit);
  return (
    <div role="group" aria-label="Giá vốn 1 cây" style={{ marginTop: 12 }}>
      <CostCheck c={check} min={settings.minMargin} inline note={salePrice ? "so với giá giảm" : undefined}>
        {cost.cost > 0 && (needsReview(check, settings.minMargin) || loss) && (
          <SuggestButton value={suggestFullPrice(cost.cost, pricing)} current={sell} label="Gợi ý giá bán" onApply={(v) => form.setFieldsValue({ price: v, salePrice: null })} />
        )}
      </CostCheck>
      {cost.cost > 0 && sell > 0 && (
        <Typography.Text type={loss ? "warning" : "secondary"} style={{ display: "block", fontSize: 12, marginTop: 4 }} role="note" aria-label="Khách bỏ cọc">
          {loss && <WarningOutlined aria-hidden style={{ marginInlineEnd: 4 }} />}
          Khách cọc {settings.depositPercent}% rồi không nhận: cọc {formatMoney(deposit.deposit)} − nguyên liệu {formatMoney(deposit.cost)} − ship {formatMoney(deposit.shipping)} (phí giao mặc định) ={" "}
          <strong>{deposit.left < 0 ? `lỗ ${formatMoney(-deposit.left)}` : `còn ${formatMoney(deposit.left)}`}</strong>
          {loss && ` · giá từ ${formatMoney(deposit.minPrice)} thì không lỗ`}
        </Typography.Text>
      )}
    </div>
  );
});
