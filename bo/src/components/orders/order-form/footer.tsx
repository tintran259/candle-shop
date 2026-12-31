import { Button, Col, Flex, Form, Grid, Input, Row, Typography } from "antd";
import { FormSection } from "@/components/form/form-section";
import { GreetingCodeField } from "@/components/orders/order-form/greeting-field";
import { formatMoney } from "@/lib/format";

type Props = {
  // Màn rộng đã có tóm tắt bên phải — chân drawer chỉ còn nút
  wide: boolean;
  total: number;
  editing: boolean;
  // Đang chờ máy chủ nhận đơn: khóa các nút
  submitting: boolean;
  // Hủy (sửa đơn) / Lưu nháp (tạo đơn): đóng drawer
  onClose: () => void;
  // Bỏ đơn đang tạo
  onDiscard: () => void;
  onSubmit: () => void;
};

// Chân drawer Tạo / Sửa đơn: tổng đơn (màn hẹp), Hủy hoặc Bỏ đơn + Lưu nháp, nút Tạo đơn / Lưu thay đổi
export function OrderFormFooter({ wide, total, editing, submitting, onClose, onDiscard, onSubmit }: Props) {
  // Điện thoại: nút chính chiếm trọn một hàng (dễ bấm, không lệch trái)
  const phone = Grid.useBreakpoint().sm === false;
  return (
    <Flex gap={12} align="center" wrap>
      {!wide && (
        <Flex vertical style={{ marginRight: "auto" }}>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Tổng đơn
          </Typography.Text>
          <Typography.Text strong className="tabular" style={{ fontSize: 18 }}>
            {formatMoney(total)}
          </Typography.Text>
        </Flex>
      )}
      {editing ? (
        <Button disabled={submitting} onClick={onClose} style={wide ? { marginLeft: "auto" } : undefined}>
          Hủy
        </Button>
      ) : (
        <>
          <Button type="text" danger disabled={submitting} onClick={onDiscard} style={wide ? { marginLeft: "auto" } : undefined}>
            Bỏ đơn
          </Button>
          <Button disabled={submitting} onClick={onClose}>
            Lưu nháp
          </Button>
        </>
      )}
      <Button type="primary" loading={submitting} onClick={onSubmit} block={phone} style={phone ? { flexBasis: "100%" } : undefined}>
        {editing ? "Lưu thay đổi" : "Tạo đơn"} · {formatMoney(total)}
      </Button>
    </Flex>
  );
}

// Khối Ghi chú: ghi chú của khách và ghi chú nội bộ; greeting: thêm ô Mã thiệp lời chúc (form Tạo đơn)
export function NoteFields({ greeting }: { greeting?: boolean }) {
  const screens = Grid.useBreakpoint();
  return (
    <FormSection title="Ghi chú">
      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Form.Item name="note" label="Ghi chú của khách" style={{ marginBottom: screens.md ? 0 : undefined }}>
            <Input.TextArea autoSize={{ minRows: 2, maxRows: 4 }} maxLength={300} placeholder="VD: Gói quà, giao giờ hành chính…" />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item name="internalNote" label="Ghi chú nội bộ" style={{ marginBottom: 0 }}>
            <Input.TextArea autoSize={{ minRows: 2, maxRows: 4 }} maxLength={300} placeholder="Chỉ shop thấy" />
          </Form.Item>
        </Col>
        {greeting && (
          <Col xs={24} md={12} style={{ marginTop: 16 }}>
            <GreetingCodeField />
          </Col>
        )}
      </Row>
    </FormSection>
  );
}
