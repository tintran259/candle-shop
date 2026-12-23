import { CheckCircleFilled } from "@ant-design/icons";
import { Flex, Grid, Typography } from "antd";
import type { ReactNode } from "react";

type Props = {
  // Nút chữ nguy hiểm (Xóa, Bỏ nháp…) — máy tính bên trái, điện thoại hàng trên bên phải
  start?: ReactNode;
  // Dòng trạng thái ngắn ("Có thay đổi chưa lưu", "Đã lưu nháp")
  status?: ReactNode;
  // Nút phụ (Hủy, Đóng, Bỏ) và nút chính
  secondary?: ReactNode;
  primary: ReactNode;
};

// Chân drawer dùng chung (docs/pages/common.md#mẫu-dùng-chung-trên-điện-thoại).
// Máy tính: một hàng — nút xóa, trạng thái, rồi nút phụ + nút chính dồn phải.
// Điện thoại: hàng trên trạng thái (trái) + nút xóa (phải); hàng dưới nút phụ (1 phần) + nút chính (2 phần), cao 44px (styles/mobile.css)
export function DrawerFooter({ start, status, secondary, primary }: Props) {
  const phone = Grid.useBreakpoint().sm === false;
  if (phone)
    return (
      <Flex vertical gap={8}>
        {(status || start) && (
          <Flex align="center" justify="space-between" gap={8}>
            {status || <span />}
            <Flex gap={4}>{start}</Flex>
          </Flex>
        )}
        <div className="drawer-footer-actions">
          {secondary}
          {primary}
        </div>
      </Flex>
    );
  return (
    <Flex gap={8} align="center">
      {start}
      {status}
      <Flex gap={8} style={{ marginLeft: "auto" }}>
        {secondary}
        {primary}
      </Flex>
    </Flex>
  );
}

// Dòng trạng thái của chân drawer: một dòng chữ nhỏ; saved = dấu tích xanh (vd "Đã lưu nháp")
export function DrawerStatus({ children, saved }: { children: ReactNode; saved?: boolean }) {
  return (
    <Typography.Text type="secondary" style={{ fontSize: 13, whiteSpace: "nowrap" }}>
      {saved && <CheckCircleFilled aria-hidden style={{ color: "#5b8c5a", marginRight: 6 }} />}
      {children}
    </Typography.Text>
  );
}
