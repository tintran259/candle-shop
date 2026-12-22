import { PlusOutlined } from "@ant-design/icons";
import { Button, Flex, Tag, Typography } from "antd";
import { MaterialAvatar } from "@/components/craft/material-view";
import { unitLabel } from "@/lib/craft/groups";
import { formatNumber } from "@/lib/format";
import { isMade } from "@/lib/inventory/production";
import { categoryLabels, levelMeta, materialLevel } from "@/lib/inventory/stock";
import type { Material } from "@/lib/inventory/types";

const barColor = { out: "#ff7875", low: "#ffc069", ok: "#95de64", untracked: "#d9d9d9" } as const;

type Props = {
  m: Material;
  // Lượng các đơn Đã thanh toán đang giữ
  held?: number;
  // Chỉ gắn trong bản nháp Thủ công, chưa Lưu lên web
  draftOnly: boolean;
  onReceive: () => void;
};

// Điện thoại: một nguyên liệu một thẻ (bảng Kho) — ảnh | tên, loại · mã | nút Nhập; dưới: tồn + trạng thái + ngưỡng, thanh mức tồn, đang giữ.
// Bấm thẻ (dòng bảng) để mở nguyên liệu; nút Nhập mở phiếu nhập kho
export function MaterialCard({ m, held, draftOnly, onReceive }: Props) {
  const level = materialLevel(m);
  const unit = unitLabel[m.unit];
  return (
    <div className="material-card">
      <Flex align="center" gap={12}>
        <MaterialAvatar item={m} />
        <Flex vertical style={{ flex: 1, minWidth: 0 }}>
          <Typography.Text strong ellipsis>
            {m.name}
          </Typography.Text>
          <Typography.Text type="secondary" ellipsis style={{ fontSize: 12 }}>
            {[categoryLabels[m.category], m.sku, isMade(m) && "Tự sản xuất"].filter(Boolean).join(" · ")}
          </Typography.Text>
        </Flex>
        {m.tracked && (
          <Button
            icon={<PlusOutlined />}
            aria-label={`Nhập thêm ${m.name}`}
            onClick={(e) => {
              e.stopPropagation();
              onReceive();
            }}
          >
            Nhập
          </Button>
        )}
      </Flex>
      <Flex align="center" gap={8} wrap style={{ marginTop: 10 }}>
        {level === "untracked" ? (
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            Không theo dõi tồn
          </Typography.Text>
        ) : (
          <>
            <Typography.Text strong className="tabular">
              {formatNumber(m.stock)} {unit}
            </Typography.Text>
            {level !== "ok" && (
              <Tag color={levelMeta[level].color} style={{ marginInlineEnd: 0 }}>
                {levelMeta[level].label}
              </Tag>
            )}
            <Typography.Text type="secondary" className="tabular" style={{ fontSize: 12, marginInlineStart: "auto" }}>
              Ngưỡng {formatNumber(m.lowStock)} {unit}
            </Typography.Text>
          </>
        )}
        {draftOnly && (
          <Tag color="gold" style={{ marginInlineEnd: 0 }}>
            Chưa lưu
          </Tag>
        )}
      </Flex>
      {m.tracked && (
        <div aria-hidden className="material-card-bar">
          <div style={{ width: `${Math.min(100, (m.stock / Math.max(1, m.lowStock * 2)) * 100)}%`, background: barColor[level] }} />
        </div>
      )}
      {!!held && (
        <Typography.Text type="secondary" className="tabular" style={{ display: "block", marginTop: 6, fontSize: 12 }}>
          Đang giữ {formatNumber(held)} · Dùng được {formatNumber(m.stock - held)} {unit}
        </Typography.Text>
      )}
    </div>
  );
}
