import { Card, Col, Grid, Row, Statistic, Typography } from "antd";
import type { ReactNode } from "react";

// tone: màu dòng ghi chú (mặc định đỏ — cần chú ý); color: màu con số (vd đỏ khi có nguyên liệu hết hàng)
export type PageStat = { label: string; value: number | string; note?: ReactNode; tone?: "danger" | "warning" | "secondary"; color?: string };

// Số liệu đầu trang (Đơn hàng, Sản phẩm…). Máy tính: thẻ lớn. Điện thoại: một dải thẻ nhỏ cuộn ngang (styles/mobile.css) — không đẩy danh sách xuống dưới màn hình
export function StatStrip({ stats, label }: { stats: PageStat[]; label: string }) {
  const mobile = Grid.useBreakpoint().sm === false;
  if (mobile)
    return (
      <div className="stat-strip" role="list" aria-label={label}>
        {stats.map((s) => (
          <div key={s.label} className="stat-chip" role="listitem">
            <span className="stat-chip-label">{s.label}</span>
            <strong className="stat-chip-value tabular" style={{ color: s.color }}>
              {s.value}
            </strong>
            {s.note && <span className={`stat-chip-note stat-chip-note-${s.tone ?? "danger"}`}>{s.note}</span>}
          </div>
        ))}
      </div>
    );
  return (
    <Row gutter={[16, 16]}>
      {stats.map((s) => (
        <Col key={s.label} flex="1 1 180px">
          <Card style={{ height: "100%" }}>
            <Statistic title={s.label} value={s.value} styles={{ content: { color: s.color } }} />
            {s.note && (
              <Typography.Text type={s.tone ?? "danger"} strong={s.tone !== "secondary"} style={{ fontSize: 13 }}>
                {s.note}
              </Typography.Text>
            )}
          </Card>
        </Col>
      ))}
    </Row>
  );
}
