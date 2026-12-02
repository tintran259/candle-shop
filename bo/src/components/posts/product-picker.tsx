import { SearchOutlined } from "@ant-design/icons";
import { Empty, Input, Modal } from "antd";
import { useState } from "react";
import { useProducts } from "@/hooks/use-products";
import { imageUrl } from "@/lib/craft/image";
import { formatMoney } from "@/lib/format";
import { fold } from "@/lib/search";

// Hộp chọn mẫu nến để chèn thẻ [[san-pham:id]] vào bài: ô tìm (không dấu) + danh sách mẫu đang bán (ảnh, tên, giá); bấm một mẫu là chèn
export function ProductPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (id: string) => void }) {
  const { products } = useProducts();
  const [query, setQuery] = useState("");
  const q = fold(query.trim());
  const list = products.filter((p) => p.status === "active" && (!q || fold(p.name).includes(q)));
  return (
    <Modal title="Chèn mẫu nến" open={open} onCancel={onClose} footer={null} destroyOnHidden afterOpenChange={(o) => !o && setQuery("")}>
      <Input autoFocus allowClear prefix={<SearchOutlined />} placeholder="Tìm mẫu nến" aria-label="Tìm mẫu nến" value={query} onChange={(e) => setQuery(e.target.value)} />
      <ul className="post-picker" aria-label="Mẫu nến">
        {list.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onPick(p.id)}>
              {p.images[0] ? <img src={imageUrl(p.images[0], 40)} alt="" /> : <span className="post-picker-blank" />}
              <span className="post-picker-name">{p.name}</span>
              <span className="post-picker-price">{formatMoney(p.salePrice ?? p.price)}</span>
            </button>
          </li>
        ))}
      </ul>
      {!list.length && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có mẫu đang bán khớp." />}
    </Modal>
  );
}
