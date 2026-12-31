import { CheckCircleFilled, ExclamationCircleFilled, MinusCircleOutlined, SnippetsOutlined } from "@ant-design/icons";
import { Button, Input, Modal, Radio, Typography } from "antd";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { loadAdmin, type Admin, type AddressKind } from "@/lib/address/admin";
import { channelLabels } from "@/lib/orders/create";
import { MAX_TEXT, parseCustomer, readClipboard, type PastedCustomer } from "@/lib/orders/paste";

const ROWS: { key: keyof PastedCustomer; label: string }[] = [
  { key: "name", label: "Tên khách" },
  { key: "phone", label: "Số điện thoại" },
  { key: "email", label: "Email" },
  { key: "channel", label: "Khách đặt qua" },
  { key: "address", label: "Địa chỉ giao" },
  { key: "greetingCode", label: "Mã thiệp" },
  { key: "note", label: "Ghi chú" },
];

const PASTE_EXAMPLE = "VD:\nNgô Thanh Vy\n0944 889 900\n12 Lê Lợi, P. Bến Thành, TP.HCM";

// Hộp "Dán & nhập tự động": dán tin nhắn của khách → xem trước từng ô (Kênh đặt + Mã thiệp chỉ khi tạo đơn — creating) (nhận ra / cần kiểm tra / chưa nhận ra) → điền vào form (docs/pages/address.md#dán--nhập-tự-động)
export function PasteCustomer({ open, onClose, onApply, creating }: { open: boolean; onClose: () => void; onApply: (v: PastedCustomer) => void; creating: boolean }) {
  const [text, setText] = useState("");
  const [admins, setAdmins] = useState<Partial<Record<AddressKind, Admin>>>({});
  // Số người dùng chọn khi tin có nhiều số
  const [phone, setPhone] = useState<string>();

  useEffect(() => {
    if (!open) return;
    let live = true;
    Promise.all([loadAdmin("new"), loadAdmin("old")])
      .then(([n, o]) => live && setAdmins({ new: n, old: o }))
      .catch(() => undefined);
    // Mở hộp: lấy sẵn chữ trong bộ nhớ tạm (nếu trình duyệt cho)
    readClipboard().then((t) => live && t.trim() && setText((cur) => cur || t.trim()));
    return () => {
      live = false;
    };
  }, [open]);

  // Ô chữ hiện ngay, phần đọc tin chạy sau với độ ưu tiên thấp → dán / gõ không khựng
  const shownText = useDeferredValue(text);
  const read = useMemo(() => parseCustomer(shownText, admins), [shownText, admins]);
  const picked = phone && read.phones.includes(phone) ? phone : undefined;
  const found: PastedCustomer = { ...read.values, ...(picked && { phone: picked }), ...(!creating && { channel: undefined, greetingCode: undefined }) };
  const check = { ...read.check, ...(picked && { phone: undefined }) };
  const rows = ROWS.filter((r) => creating || (r.key !== "channel" && r.key !== "greetingCode"));
  const count = rows.filter((r) => found[r.key]).length;

  const close = () => {
    setText("");
    setPhone(undefined);
    onClose();
  };

  return (
    <Modal
      open={open}
      onCancel={close}
      title="Dán & nhập tự động"
      okText={count ? `Điền ${count} ô vào form` : "Điền vào form"}
      cancelText="Hủy"
      okButtonProps={{ disabled: !count || shownText !== text }}
      onOk={() => {
        onApply(found);
        close();
      }}
      destroyOnHidden
    >
      <Typography.Paragraph type="secondary" style={{ fontSize: 13, marginBottom: 8 }}>
        Dán tin nhắn của khách (Zalo, Facebook…) — có nhãn “Tên:”, “SĐT:”, “Địa chỉ:” hay không đều được. Chỉ điền ô nhận ra được, phần còn lại của tin vào Ghi chú.
      </Typography.Paragraph>
      <Input.TextArea autoFocus value={text} onChange={(e) => setText(e.target.value)} autoSize={{ minRows: 4, maxRows: 10 }} placeholder={PASTE_EXAMPLE} aria-label="Tin nhắn của khách" />
      {text.length > MAX_TEXT && <Typography.Text type="warning">Tin quá dài, chỉ đọc {MAX_TEXT} ký tự đầu.</Typography.Text>}
      <dl className="paste-preview" aria-live="polite">
        {rows.map(({ key, label }) => {
          const v = found[key];
          const doubt = v ? check[key] : undefined;
          return (
            <div key={key} className={v ? `is-found${doubt ? " is-doubt" : ""}` : undefined}>
              <dt>
                {doubt ? <ExclamationCircleFilled aria-hidden /> : v ? <CheckCircleFilled aria-hidden /> : <MinusCircleOutlined aria-hidden />} {label}
              </dt>
              <dd>
                {key === "phone" && read.phones.length > 1 ? (
                  <Radio.Group aria-label="Chọn số nhận hàng" value={found.phone} onChange={(e) => setPhone(e.target.value)} options={read.phones.map((p) => ({ value: p, label: p }))} />
                ) : key === "channel" && v ? (
                  channelLabels[v as keyof typeof channelLabels]
                ) : (
                  v || (key === "note" || key === "greetingCode" ? "Không có" : "Chưa nhận ra")
                )}
                {doubt && <span className="paste-doubt">Cần kiểm tra: {doubt}</span>}
              </dd>
            </div>
          );
        })}
      </dl>
    </Modal>
  );
}

export function PasteButton({ onClick }: { onClick: () => void }) {
  return (
    <Button icon={<SnippetsOutlined />} onClick={onClick}>
      Dán & nhập tự động
    </Button>
  );
}
