import { Alert } from "antd";
import { useMemo } from "react";
import { formatMoney } from "@/lib/format";
import { toMap } from "@/lib/inventory/stock";
import type { Material } from "@/lib/inventory/types";
import { discountRisks, THIN_MARGIN } from "@/lib/price-list";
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
