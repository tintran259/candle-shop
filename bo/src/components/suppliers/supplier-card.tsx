import { EditOutlined, EnvironmentOutlined, GlobalOutlined, LinkOutlined, MessageOutlined, PhoneOutlined } from "@ant-design/icons";
import type { ReactNode } from "react";
import { SupplierAvatar } from "@/components/suppliers/supplier-avatar";
import { searchMap } from "@/lib/delivery/links";
import { zaloLink } from "@/lib/messages";
import { linkHost, type Supplier } from "@/lib/suppliers/types";

// Thẻ một nguồn sỉ (docs/pages/suppliers.md): đầu thẻ (ảnh / icon, tên, mô tả) bấm để sửa; dòng thông tin SĐT · địa chỉ · trang web;
// chân thẻ một hàng nút đều nhau (Gọi · Zalo · Link · Bản đồ), luôn nằm ở đáy để các thẻ cạnh nhau thẳng hàng
export function SupplierCard({ supplier: s, onEdit }: { supplier: Supplier; onEdit: () => void }) {
  const zalo = s.phone ? zaloLink(s.phone) : null;
  const actions = [
    s.phone && { key: "call", href: `tel:${s.phone.replace(/[^\d+]/g, "")}`, icon: <PhoneOutlined />, label: "Gọi", aria: `Gọi ${s.name}: ${s.phone}` },
    zalo && { key: "zalo", href: zalo, icon: <MessageOutlined />, label: "Zalo", aria: `Nhắn Zalo ${s.name}`, blank: true },
    s.link && { key: "link", href: s.link, icon: <LinkOutlined />, label: "Link", aria: `Mở link ${s.name}: ${linkHost(s.link)}`, blank: true },
    s.address && { key: "map", href: searchMap(s.address), icon: <EnvironmentOutlined />, label: "Bản đồ", aria: `Mở Google Maps ${s.name}: ${s.address}`, blank: true },
  ].filter((a) => !!a);

  return (
    <article className="supplier-card">
      <button type="button" className="supplier-card-main" onClick={onEdit} aria-label={`Sửa ${s.name}`}>
        <SupplierAvatar supplier={s} />
        <span className="supplier-card-text">
          <span className="supplier-card-name">{s.name}</span>
          {s.description && <span className="supplier-card-desc">{s.description}</span>}
        </span>
        <EditOutlined className="supplier-card-edit" aria-hidden />
      </button>

      {(s.phone || s.address || s.link) && (
        <ul className="supplier-card-info">
          {s.phone && <Info icon={<PhoneOutlined />}>{s.phone}</Info>}
          {s.address && (
            <Info icon={<EnvironmentOutlined />} className="supplier-card-address">
              {s.address}
            </Info>
          )}
          {s.link && <Info icon={<GlobalOutlined />}>{linkHost(s.link)}</Info>}
        </ul>
      )}

      {actions.length > 0 && (
        <nav className="supplier-card-actions" aria-label={`Liên hệ ${s.name}`} style={{ gridTemplateColumns: `repeat(${actions.length}, minmax(0, 1fr))` }}>
          {actions.map((a) => (
            <a key={a.key} href={a.href} aria-label={a.aria} className="supplier-card-action" {...(a.blank && { target: "_blank", rel: "noreferrer" })}>
              {a.icon}
              <span>{a.label}</span>
            </a>
          ))}
        </nav>
      )}
    </article>
  );
}

function Info({ icon, className, children }: { icon: ReactNode; className?: string; children: ReactNode }) {
  return (
    <li className={className}>
      <span className="supplier-card-info-icon" aria-hidden>
        {icon}
      </span>
      <span className="supplier-card-info-text">{children}</span>
    </li>
  );
}
