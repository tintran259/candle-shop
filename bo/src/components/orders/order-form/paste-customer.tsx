import { CheckCircleFilled, MinusCircleOutlined, SnippetsOutlined } from "@ant-design/icons";
import { Button, Input, Modal, Typography } from "antd";
import { useEffect, useMemo, useState } from "react";
import { loadAdmin, type Admin, type AddressKind } from "@/lib/address/admin";
import { channelLabels } from "@/lib/orders/create";
import { parseCustomer, readClipboard, type PastedCustomer } from "@/lib/orders/paste";

const ROWS: { key: keyof PastedCustomer; label: string }[] = [
  { key: "name", label: "Tên khách" },
  { key: "phone", label: "Số điện thoại" },
  { key: "email", label: "Email" },
  { key: "channel", label: "Khách đặt qua" },
  { key: "address", label: "Địa chỉ giao" },
];

const PASTE_EXAMPLE = "VD:\nNgô Thanh Vy\n0944 889 900\n12 Lê Lợi, P. Bến Thành, TP.HCM";

// Hộp "Dán & nhập tự động": dán tin nhắn của khách → xem trước tên, SĐT, email, kênh, địa chỉ nhận được → điền vào form (docs/pages/address.md#dán--nhập-tự-động)
export function PasteCustomer({ open, onClose, onApply, withChannel }: { open: boolean; onClose: () => void; onApply: (v: PastedCustomer) => void; withChannel: boolean }) {
  const [text, setText] = useState("");
  const [admins, setAdmins] = useState<Partial<Record<AddressKind, Admin>>>({});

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

  const found = useMemo(() => {
    const v = parseCustomer(text, admins);
    if (!withChannel) delete v.channel;
    return v;
  }, [text, admins, withChannel]);
  const rows = ROWS.filter((r) => withChannel || r.key !== "channel");
  const count = rows.filter((r) => found[r.key]).length;

  const close = () => {
    setText("");
    onClose();
  };

  return (
    <Modal
      open={open}
      onCancel={close}
      title="Dán & nhập tự động"
      okText={count ? `Điền ${count} ô vào form` : "Điền vào form"}
      cancelText="Hủy"
      okButtonProps={{ disabled: !count }}
      onOk={() => {
        onApply(found);
        close();
      }}
      destroyOnHidden
    >
      <Typography.Paragraph type="secondary" style={{ fontSize: 13, marginBottom: 8 }}>
        Dán tin nhắn của khách (Zalo, Facebook…) — có nhãn “Tên:”, “SĐT:”, “Địa chỉ:” hay không đều được. Chỉ điền ô nhận ra được, ô khác giữ nguyên.
      </Typography.Paragraph>
      <Input.TextArea autoFocus value={text} onChange={(e) => setText(e.target.value)} autoSize={{ minRows: 4, maxRows: 10 }} placeholder={PASTE_EXAMPLE} aria-label="Tin nhắn của khách" />
      <dl className="paste-preview" aria-live="polite">
        {rows.map((r) => {
          const v = found[r.key];
          return (
            <div key={r.key} className={v ? "is-found" : undefined}>
              <dt>
                {v ? <CheckCircleFilled aria-hidden /> : <MinusCircleOutlined aria-hidden />} {r.label}
              </dt>
              <dd>{v ? (r.key === "channel" ? channelLabels[v as keyof typeof channelLabels] : v) : "Chưa nhận ra"}</dd>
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
