import { Flex, Typography } from "antd";
import type { ReactNode } from "react";

// Dòng thông tin: icon nhỏ + nhãn xám + nội dung (dùng trong drawer đơn hàng, khách hàng).
// Cột icon luôn rộng 16px (kể cả không có icon) — nhãn / nội dung mọi dòng thẳng một cột
export function InfoRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <Flex gap={12} align="flex-start">
      <span aria-hidden style={{ color: "#6b6b6b", marginTop: 2, width: 16, flexShrink: 0, display: "inline-flex", justifyContent: "center" }}>
        {icon}
      </span>
      <Flex vertical style={{ minWidth: 0, flex: 1 }}>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {label}
        </Typography.Text>
        {children}
      </Flex>
    </Flex>
  );
}
