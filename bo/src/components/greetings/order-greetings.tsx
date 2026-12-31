// Mục "Thiệp lời chúc" trong chi tiết đơn: thiệp đã gắn (xem, in thẻ QR, bỏ gắn), gắn thiệp khách gửi mã (vd K7QM-2X9P trong tin Zalo), tạo thiệp hộ khách.
// Gắn đơn cho thiệp chờ thì thiệp mở (docs/pages/greetings.md)
import { PlusOutlined, PrinterOutlined } from "@ant-design/icons";
import { App, Button, Flex, Input, Tag, Typography } from "antd";
import { useState } from "react";
import { FormSection } from "@/components/form/form-section";
import { GreetingFormModal, GreetingViewModal } from "@/components/greetings/greeting-modals";
import { downloadQrTags } from "@/components/greetings/qr-tags-export";
import { useGreetings } from "@/hooks/use-greetings";
import { useSaving } from "@/hooks/use-saving";
import { formatCode, statusMeta, templateName, type Greeting } from "@/lib/greetings/types";
import type { Order } from "@/lib/orders/types";

export function OrderGreetingsSection({ order }: { order: Order }) {
  const { message } = App.useApp();
  const { greetings, update, findByCode } = useGreetings();
  const { saving, run } = useSaving();
  const [code, setCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState<Greeting | null>(null);
  const mine = greetings.filter((g) => g.orderId === order.id || g.orderCode === order.code);

  const attach = async () => {
    const g = await findByCode(code);
    if (!g) return void message.error(`Không tìm thấy thiệp ${code.trim()} — kiểm tra lại mã khách gửi.`);
    if (g.orderCode && g.orderCode !== order.code) return void message.error(`Thiệp ${formatCode(g.code)} đang gắn đơn ${g.orderCode}.`);
    if (await run(() => update(g.id, { orderCode: order.code }), `Đã gắn thiệp gửi ${g.to}`)) setCode("");
  };

  return (
    <FormSection title={`Thiệp lời chúc${mine.length ? ` (${mine.length})` : ""}`}>
      <Flex vertical gap={10}>
        {mine.map((g) => (
          <Flex key={g.id} gap={8} align="center" wrap style={{ padding: 10, background: "#faf8f5", borderRadius: 10 }}>
            <Flex vertical style={{ flex: 1, minWidth: 160 }}>
              <Typography.Text>
                <b className="tabular">{formatCode(g.code)}</b> · gửi <b>{g.to}</b> · từ {g.from}
              </Typography.Text>
              <Typography.Text type="secondary" ellipsis style={{ fontSize: 12 }}>
                {templateName(g.template)} · “{g.message}”
              </Typography.Text>
            </Flex>
            <Tag color={statusMeta[g.status].color}>{statusMeta[g.status].label}</Tag>
            <Button size="small" onClick={() => setViewing(g)}>
              Xem
            </Button>
            <Button size="small" icon={<PrinterOutlined />} onClick={() => void downloadQrTags([g]).catch(() => message.error("Chưa tạo được file PDF, thử lại."))}>
              In thẻ QR
            </Button>
            <Button size="small" type="text" danger disabled={saving} onClick={() => void run(() => update(g.id, { orderCode: null }), "Đã bỏ gắn thiệp")}>
              Bỏ gắn
            </Button>
          </Flex>
        ))}
        <Flex gap={8} wrap>
          <Input
            placeholder="Mã thiệp khách gửi, vd K7QM-2X9P"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onPressEnter={() => code.trim() && void attach()}
            style={{ flex: 1, minWidth: 200 }}
            aria-label="Mã thiệp"
          />
          <Button loading={saving} disabled={!code.trim()} onClick={() => void attach()}>
            Gắn thiệp
          </Button>
          <Button icon={<PlusOutlined />} onClick={() => setCreating(true)}>
            Tạo thiệp hộ khách
          </Button>
        </Flex>
      </Flex>
      {creating && <GreetingFormModal open orderCode={order.code} onClose={() => setCreating(false)} />}
      <GreetingViewModal greeting={viewing} onClose={() => setViewing(null)} />
    </FormSection>
  );
}
