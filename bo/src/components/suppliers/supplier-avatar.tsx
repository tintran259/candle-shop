import { imageUrl } from "@/lib/craft/image";
import type { Supplier } from "@/lib/suppliers/types";
import { supplierIcons } from "./supplier-icons";

// Ảnh đại diện: ảnh nếu có, không thì icon, không có nữa thì chữ cái đầu của tên
export function SupplierAvatar({ supplier, size = 48 }: { supplier: Pick<Supplier, "name" | "image" | "icon">; size?: number }) {
  const { name, image, icon } = supplier;
  const style = { width: size, height: size, fontSize: Math.round(size * 0.45) };
  if (image) return <img className="supplier-avatar" src={imageUrl(image, size * 2)} alt="" style={style} />;
  return (
    <span className="supplier-avatar is-icon" aria-hidden style={style}>
      {icon ? supplierIcons[icon].icon : (name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}
