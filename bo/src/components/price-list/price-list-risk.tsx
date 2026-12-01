import { Alert, Button } from "antd";
import { useMemo } from "react";
import { formatMoney } from "@/lib/format";
import { toMap } from "@/lib/inventory/stock";
import type { Material, MaterialCategory } from "@/lib/inventory/types";
import { discountRisks, materialMarkupRisk, THIN_MARGIN } from "@/lib/price-list";
import type { Product } from "@/lib/products/types";

const pct = (x: number) => `${Math.round(x * 100)}%`;
const SHOW = 5;

// Cảnh báo chiết khấu sản phẩm trong hộp Xuất bảng giá (docs/pages/price-list.md#cảnh-báo-chiết-khấu): giá sỉ so với giá vốn công thức.
// Chỉ nhắc, không chặn xuất; PDF không ghi giá vốn
export function DiscountRiskAlert({ products, materials, discount }: { products: Product[]; materials: Material[]; discount: number }) {
  const map = useMemo(() => toMap(materials), [materials]);
  const { risks, unchecked, maxSafe } = useMemo(() => discountRisks(products, map, discount), [products, map, discount]);
  const losses = risks.filter((r) => r.loss).length;
  const safeLine = maxSafe !== null ? `Chiết khấu tối đa để không sản phẩm nào lỗ: ${maxSafe}%.` : "";
  const uncheckedLine = unchecked ? ` ${unchecked} sản phẩm chưa có công thức / giá nhập nên chưa kiểm tra được.` : "";

  if (!risks.length) {
    if (maxSafe === null) return unchecked ? <Alert className="pl-risk" type="info" showIcon title={`Chưa kiểm tra được lãi:${uncheckedLine}`} /> : null;
    return <Alert className="pl-risk" type="success" showIcon title={`Mọi sản phẩm vẫn lãi từ ${pct(THIN_MARGIN)} trở lên với giá sỉ. ${safeLine}${uncheckedLine}`} />;
  }
  const title = losses
    ? `${losses} sản phẩm bị lỗ${risks.length > losses ? `, ${risks.length - losses} lãi dưới ${pct(THIN_MARGIN)}` : ""} với chiết khấu ${discount}%`
    : `${risks.length} sản phẩm lãi dưới ${pct(THIN_MARGIN)} với chiết khấu ${discount}%`;
  return (
    <Alert
      className="pl-risk"
      type={losses ? "error" : "warning"}
      showIcon
      title={title}
      description={
        <>
          <ul className="pl-risk-list">
            {risks.slice(0, SHOW).map((r) => (
              <li key={r.id}>
                <b>{r.name}</b>: giá sỉ {formatMoney(r.wholesale)} · vốn {formatMoney(r.cost)} ·{" "}
                <span className={r.loss ? "pl-risk-loss" : undefined}>{r.loss ? `lỗ ${formatMoney(r.cost - r.wholesale)}` : `lãi ${pct(r.margin)}`}</span>
              </li>
            ))}
            {risks.length > SHOW && <li>… và {risks.length - SHOW} sản phẩm khác</li>}
          </ul>
          <div>
            {safeLine}
            {uncheckedLine} Giá vốn theo công thức sản phẩm và giá nhập hiện tại trong Kho; file PDF không ghi giá vốn.
          </div>
        </>
      }
    />
  );
}

// Cảnh báo nguyên liệu bán lại (khối Nguyên liệu): % lời không bù đủ % chiết khấu → giá sỉ thấp hơn giá nhập. Chỉ nhắc, không chặn xuất
// onMarkup: nút "Dùng lời X%" điền % lời đủ lãi
export function MaterialRiskAlert({
  materials,
  categories,
  markup,
  discount,
  onMarkup,
}: {
  materials: Material[];
  categories: MaterialCategory[];
  markup: number;
  discount: number;
  onMarkup: (n: number) => void;
}) {
  const { total, loss, thin, breakEven, safe } = useMemo(() => materialMarkupRisk(materials, categories, markup, discount), [materials, categories, markup, discount]);
  if (!total) return null;
  const need = breakEven !== null && safe !== null ? ` Cần lời tối thiểu ${breakEven}% để hòa vốn, ${safe}% để còn lãi ${pct(THIN_MARGIN)} sau chiết khấu ${discount}%.` : "";
  const fix = safe !== null && safe > markup && (
    <Button size="small" onClick={() => onMarkup(safe)}>
      Dùng lời {safe}%
    </Button>
  );
  if (loss) {
    return (
      <Alert
        className="pl-risk"
        type="error"
        showIcon
        title={`${loss}/${total} nguyên liệu có giá sỉ thấp hơn giá nhập (lời ${markup}%, chiết khấu ${discount}%)`}
        description={`Bán theo file này sẽ lỗ.${need}`}
        action={fix}
      />
    );
  }
  if (thin) {
    return <Alert className="pl-risk" type="warning" showIcon title={`${thin}/${total} nguyên liệu lãi dưới ${pct(THIN_MARGIN)} trên giá sỉ`} description={need.trim()} action={fix} />;
  }
  return <Alert className="pl-risk" type="success" showIcon title={`Giá sỉ mọi nguyên liệu vẫn lãi từ ${pct(THIN_MARGIN)} trở lên so với giá nhập.`} />;
}
