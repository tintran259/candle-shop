// Hộp thoại của Thiệp lời chúc: tạo hộ khách / sửa nội dung, gắn đơn theo mã đơn, xem nội dung thiệp
import { App, Button, Flex, Form, Image, Input, Modal, Select, Tag, Typography } from "antd";
import { useState } from "react";
import { ImageUpload } from "@/components/form/image-upload";
import { useGreetings } from "@/hooks/use-greetings";
import { useSaving } from "@/hooks/use-saving";
import { imageUrl } from "@/lib/image";
import { formatCode, greetingUrl, LIMITS, statusMeta, templateName, TEMPLATES, type Greeting, type GreetingInput } from "@/lib/greetings/types";

type Values = GreetingInput & { orderCode?: string };

// greeting: sửa; không có: tạo hộ khách (thiệp mở ngay, gắn đơn nếu nhập mã đơn)
export function GreetingFormModal({ open, greeting, orderCode, onClose }: { open: boolean; greeting?: Greeting; orderCode?: string; onClose: () => void }) {
  const [form] = Form.useForm<Values>();
  const { create, update } = useGreetings();
  const { saving, run } = useSaving();
  const submit = async (v: Values) => {
    const input: GreetingInput = { template: v.template, to: v.to.trim(), from: v.from.trim(), message: v.message.trim(), photos: v.photos ?? [] };
    const work = greeting ? () => update(greeting.id, input) : () => create({ ...input, orderCode: v.orderCode?.trim() || undefined });
    if (await run(work, greeting ? `Đã lưu thiệp gửi ${input.to}` : `Đã tạo thiệp gửi ${input.to}`)) onClose();
  };
  const initial: Partial<Values> = greeting
    ? { template: greeting.template, to: greeting.to, from: greeting.from, message: greeting.message, photos: greeting.photos }
    : { template: "thu-tay", photos: [], orderCode };
  return (
    <Modal
      open={open}
      title={greeting ? `Sửa thiệp ${formatCode(greeting.code)}` : "Tạo thiệp hộ khách"}
      onCancel={() => !saving && onClose()}
      okText={greeting ? "Lưu" : "Tạo thiệp"}
      cancelText="Hủy"
      confirmLoading={saving}
      onOk={() => form.submit()}
      destroyOnHidden
      width={560}
    >
      <Form form={form} layout="vertical" initialValues={initial} onFinish={submit} requiredMark={false}>
        <Form.Item name="template" label="Mẫu thiệp">
          <Select options={TEMPLATES.map((t) => ({ value: t.id, label: `${t.name} — ${t.hint}` }))} />
        </Form.Item>
        <Flex gap={12}>
          <Form.Item name="to" label="Gửi tới" style={{ flex: 1 }} rules={[{ required: true, whitespace: true, message: "Nhập tên người nhận." }]}>
            <Input maxLength={LIMITS.to} />
          </Form.Item>
          <Form.Item name="from" label="Ký tên" style={{ flex: 1 }} rules={[{ required: true, whitespace: true, message: "Nhập tên người gửi." }]}>
            <Input maxLength={LIMITS.from} />
          </Form.Item>
        </Flex>
        <Form.Item name="message" label="Lời chúc" rules={[{ required: true, whitespace: true, message: "Viết lời chúc." }]}>
          <Input.TextArea rows={4} maxLength={LIMITS.message} showCount />
        </Form.Item>
        <Form.Item name="photos" label={`Ảnh (tối đa ${LIMITS.photos})`}>
          <ImageUpload max={LIMITS.photos} cropHint="trong thiệp lời chúc" />
        </Form.Item>
        {!greeting && (
          <Form.Item name="orderCode" label="Mã đơn (không bắt buộc)" extra="Có mã đơn thì gắn luôn. Thiệp shop tạo mở ngay, không cần chờ gắn đơn.">
            <Input placeholder="SC261231001" />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
}

// Gắn / đổi / bỏ đơn của thiệp. Gắn đơn cho thiệp chờ thì thiệp mở
export function AttachOrderModal({ greeting, onClose }: { greeting: Greeting | null; onClose: () => void }) {
  const { update } = useGreetings();
  const { saving, run } = useSaving();
  const [code, setCode] = useState(greeting?.orderCode ?? "");
  if (!greeting) return null;
  const save = async (orderCode: string | null) => {
    const done = orderCode ? `Đã gắn thiệp ${formatCode(greeting.code)} vào đơn ${orderCode}` : "Đã bỏ gắn đơn";
    if (await run(() => update(greeting.id, { orderCode }), done)) onClose();
  };
  return (
    <Modal
      open
      title={`Gắn đơn cho thiệp ${formatCode(greeting.code)}`}
      onCancel={() => !saving && onClose()}
      destroyOnHidden
      footer={
        <Flex justify="space-between">
          {greeting.orderCode ? (
            <Button danger type="text" disabled={saving} onClick={() => void save(null)}>
              Bỏ gắn đơn
            </Button>
          ) : (
            <span />
          )}
          <Button type="primary" loading={saving} disabled={!code.trim()} onClick={() => void save(code.trim())}>
            Gắn đơn
          </Button>
        </Flex>
      }
    >
      <Typography.Paragraph type="secondary">
        Gửi tới <b>{greeting.to}</b> · từ {greeting.from}.{greeting.status === "draft" && " Gắn đơn xong thiệp mở — người nhận quét QR là đọc được, khách không sửa được nữa."}
      </Typography.Paragraph>
      <Input autoFocus value={code} placeholder="Mã đơn, vd SC261231001" onChange={(e) => setCode(e.target.value)} onPressEnter={() => code.trim() && void save(code.trim())} />
    </Modal>
  );
}

export function GreetingViewModal({ greeting, onClose }: { greeting: Greeting | null; onClose: () => void }) {
  const { message } = App.useApp();
  if (!greeting) return null;
  const url = greetingUrl(greeting.code);
  return (
    <Modal open title={`Thiệp ${formatCode(greeting.code)}`} onCancel={onClose} footer={null} destroyOnHidden>
      <Flex vertical gap={10}>
        <Flex gap={8} wrap>
          <Tag color={statusMeta[greeting.status].color}>{statusMeta[greeting.status].label}</Tag>
          <Tag>{templateName(greeting.template)}</Tag>
          {greeting.orderCode && <Tag>Đơn {greeting.orderCode}</Tag>}
        </Flex>
        <Typography.Text>
          Gửi tới <b>{greeting.to}</b> · ký tên <b>{greeting.from}</b>
        </Typography.Text>
        <Typography.Paragraph style={{ whiteSpace: "pre-line", margin: 0, padding: 12, background: "#faf8f5", borderRadius: 8 }}>{greeting.message}</Typography.Paragraph>
        {greeting.photos.length > 0 && (
          <Image.PreviewGroup>
            <Flex gap={8}>
              {greeting.photos.map((p) => (
                <Image key={p} src={imageUrl(p, 240)} preview={{ src: p }} width={96} height={96} style={{ objectFit: "cover", borderRadius: 8 }} alt="Ảnh trong thiệp" />
              ))}
            </Flex>
          </Image.PreviewGroup>
        )}
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          Link người nhận:{" "}
          <Typography.Link href={url} target="_blank" rel="noopener noreferrer">
            {url}
          </Typography.Link>{" "}
          <Button size="small" type="text" onClick={() => void navigator.clipboard.writeText(url).then(() => message.success("Đã chép link"))}>
            Chép
          </Button>
        </Typography.Text>
        {greeting.status !== "active" && (
          <Typography.Text type="warning" style={{ fontSize: 13 }}>
            Thiệp chưa mở — người nhận mở link chỉ thấy “{greeting.status === "draft" ? "Thiệp đang được chuẩn bị" : "Không tìm thấy thiệp"}”.
          </Typography.Text>
        )}
      </Flex>
    </Modal>
  );
}
