import { SearchOutlined } from "@ant-design/icons";
import { Input, type InputProps } from "antd";
import { useEffect, useState } from "react";

type Props = Omit<InputProps, "value" | "onChange"> & { value: string; onSearch: (q: string) => void; ms?: number };

// Ô tìm trên danh sách lọc trong máy: chữ đang gõ giữ trong ô, ngừng gõ ms mới báo lên trang (trang không render lại theo từng phím, bảng không co giãn).
// Bộ lọc đổi từ ngoài (Xóa bộ lọc, link có sẵn chữ tìm) thì ô lấy theo
export function SearchInput({ value, onSearch, ms = 200, ...rest }: Props) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    setText(value);
  }
  useEffect(() => {
    if (text === value) return;
    const t = setTimeout(() => onSearch(text), ms);
    return () => clearTimeout(t);
  }, [text, value, ms, onSearch]);
  return <Input allowClear prefix={<SearchOutlined style={{ color: "#6b6b6b" }} />} {...rest} value={text} onChange={(e) => setText(e.target.value)} />;
}
