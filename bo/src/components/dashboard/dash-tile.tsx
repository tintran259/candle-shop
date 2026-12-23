import { RightOutlined } from "@ant-design/icons";
import type { ReactNode } from "react";
import { Link } from "react-router";

// Ô số liệu gọn trên điện thoại (styles/mobile.css .dash-tile): bấm cả ô để mở danh sách liên quan, không có dòng link riêng.
// wide: chiếm cả hàng trong lưới hai cột
export function DashTile({ to, label, value, sub, wide, valueColor }: { to: string; label: string; value: ReactNode; sub?: ReactNode; wide?: boolean; valueColor?: string }) {
  return (
    <Link to={to} className={`dash-tile${wide ? " dash-tile-wide" : ""}`}>
      <span className="dash-tile-label">
        {label}
        <RightOutlined aria-hidden className="dash-tile-arrow" />
      </span>
      <strong className="dash-tile-value big-number" style={{ color: valueColor }}>
        {value}
      </strong>
      {sub && <span className="dash-tile-sub">{sub}</span>}
    </Link>
  );
}

// Lưới hai cột chứa các DashTile
export const DashTiles = ({ label, children }: { label: string; children: ReactNode }) => (
  <nav className="dash-tiles" aria-label={label}>
    {children}
  </nav>
);
