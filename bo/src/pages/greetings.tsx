import { DeleteOutlined, EditOutlined, EyeInvisibleOutlined, EyeOutlined, LinkOutlined, MoreOutlined, PlusOutlined, PrinterOutlined } from "@ant-design/icons";
import { App, Button, Card, Dropdown, Empty, Flex, Grid, Input, Segmented, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { AttachOrderModal, GreetingFormModal, GreetingViewModal } from "@/components/greetings/greeting-modals";
import { downloadQrTags } from "@/components/greetings/qr-tags-export";
import { CategoriesSkeleton } from "@/components/skeletons";
import { Tooltip } from "@/components/tooltip";
import { useGreetings } from "@/hooks/use-greetings";
import { useSaving } from "@/hooks/use-saving";
import { formatNumber } from "@/lib/format";
import { draftDaysLeft, formatCode, greetingUrl, normalizeCode, statusMeta, templateName, type Greeting, type GreetingStatus } from "@/lib/greetings/types";
import { useTitle } from "@/lib/use-title";

type Filter = GreetingStatus | "all";

// Bán hàng › Thiệp lời chúc (docs/pages/greetings.md): thiệp khách tạo trên web (chờ gắn đơn) + thiệp shop tạo hộ.
// Gắn đơn → thiệp mở; In thẻ QR (PDF) để gửi kèm hũ nến; xem, sửa, ẩn, xóa
export function GreetingsPage() {
  useTitle("Thiệp lời chúc");
  const { message, modal } = App.useApp();
  const { greetings, loading, update, remove } = useGreetings();
  const { run } = useSaving();
  const phone = Grid.useBreakpoint().md === false;
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<Greeting | "new" | null>(null);
  const [attach, setAttach] = useState<Greeting | null>(null);
  const [viewing, setViewing] = useState<Greeting | null>(null);
  const [printing, setPrinting] = useState(false);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const code = normalizeCode(query);
    return greetings.filter(
      (g) =>
        (filter === "all" || g.status === filter) &&
        (!q || (code.length >= 3 && g.code.includes(code)) || g.to.toLowerCase().includes(q) || g.from.toLowerCase().includes(q) || (g.orderCode ?? "").toLowerCase().includes(q)),
    );
  }, [greetings, filter, query]);
  const count = (s: GreetingStatus) => greetings.filter((g) => g.status === s).length;

  const print = async (list: Greeting[]) => {
    const notOpen = list.filter((g) => g.status !== "active").length;
    if (
      notOpen &&
      !(await modal.confirm({ title: `${notOpen} thiệp chưa mở`, content: "Người nhận quét QR sẽ chưa đọc được tới khi thiệp mở (gắn đơn). Vẫn in?", okText: "Vẫn in", cancelText: "Hủy" }))
    )
      return;
    setPrinting(true);
    try {
      await downloadQrTags(list);
    } catch {
      message.error("Chưa tạo được file PDF, thử lại.");
    } finally {
      setPrinting(false);
    }
  };

  if (loading) return <CategoriesSkeleton />;

  const menu = (g: Greeting) => ({
    items: [
      { key: "view", icon: <EyeOutlined />, label: "Xem nội dung", onClick: () => setViewing(g) },
      {
        key: "web",
        icon: <LinkOutlined />,
        label: (
          <a href={greetingUrl(g.code)} target="_blank" rel="noopener noreferrer">
            Mở trên web
          </a>
        ),
      },
      { key: "edit", icon: <EditOutlined />, label: "Sửa nội dung", onClick: () => setEditing(g) },
      g.status === "hidden"
        ? { key: "show", icon: <EyeOutlined />, label: "Mở lại thiệp", onClick: () => void run(() => update(g.id, { status: "active" }), "Đã mở lại thiệp") }
        : { key: "hide", icon: <EyeInvisibleOutlined />, label: "Ẩn thiệp", onClick: () => void run(() => update(g.id, { status: "hidden" }), "Đã ẩn thiệp — người nhận không mở được nữa") },
      { type: "divider" as const },
      {
        key: "delete",
        danger: true,
        icon: <DeleteOutlined />,
        label: "Xóa thiệp",
        onClick: () =>
          void modal.confirm({
            title: `Xóa thiệp ${formatCode(g.code)}?`,
            content: "Xóa cả ảnh trong thiệp. Thẻ QR đã in sẽ báo không tìm thấy thiệp.",
            okText: "Xóa",
            okButtonProps: { danger: true },
            cancelText: "Hủy",
            onOk: () => void run(() => remove(g.id), "Đã xóa thiệp"),
          }),
      },
    ],
  });

  const who = (g: Greeting) => (
    <Flex vertical gap={2}>
      <Typography.Text>
        <Typography.Text strong className="tabular" style={{ letterSpacing: ".04em" }}>
          {formatCode(g.code)}
        </Typography.Text>{" "}
        · gửi <b>{g.to}</b>
      </Typography.Text>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {templateName(g.template)} · từ {g.from} · {g.photos.length ? `${g.photos.length} ảnh` : "không ảnh"} · {g.source === "shop" ? "shop tạo" : "khách tạo"}{" "}
        {dayjs(g.createdAt).format("DD/MM HH:mm")}
      </Typography.Text>
    </Flex>
  );
  const state = (g: Greeting) => (
    <Flex vertical gap={2} align="flex-start">
      <Tag color={statusMeta[g.status].color} style={{ marginInlineEnd: 0 }}>
        {statusMeta[g.status].label}
      </Tag>
      {g.status === "draft" && !g.orderCode && (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          Tự xóa sau {draftDaysLeft(g)} ngày
        </Typography.Text>
      )}
    </Flex>
  );
  const order = (g: Greeting) =>
    g.orderCode ? (
      <Button type="link" size="small" style={{ padding: 0 }} onClick={() => setAttach(g)}>
        {g.orderCode}
      </Button>
    ) : (
      <Button size="small" onClick={() => setAttach(g)}>
        Gắn đơn
      </Button>
    );
  const actions = (g: Greeting) => (
    <Flex gap={4} justify="flex-end">
      <Tooltip title="In thẻ QR">
        <Button icon={<PrinterOutlined />} aria-label={`In thẻ QR thiệp ${formatCode(g.code)}`} loading={printing} onClick={() => void print([g])} />
      </Tooltip>
      <Dropdown menu={menu(g)} trigger={["click"]}>
        <Button type="text" icon={<MoreOutlined />} aria-label={`Thao tác thiệp ${formatCode(g.code)}`} />
      </Dropdown>
    </Flex>
  );
  const picked = greetings.filter((g) => selected.includes(g.id));

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="flex-end" gap={12} wrap>
        <div>
          <Typography.Title level={3} style={{ marginBottom: 4 }}>
            Thiệp lời chúc
          </Typography.Title>
          <Typography.Text type="secondary">Khách tạo ở trang Lời chúc trên web rồi gửi mã khi đặt nến, hoặc bạn tạo hộ. Thiệp khách tạo chỉ mở khi gắn vào đơn.</Typography.Text>
        </div>
        <Flex gap={8}>
          {picked.length > 0 && (
            <Button icon={<PrinterOutlined />} loading={printing} onClick={() => void print(picked)}>
              In {picked.length} thẻ QR
            </Button>
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing("new")}>
            Tạo thiệp hộ khách
          </Button>
        </Flex>
      </Flex>

      <Card styles={{ body: { padding: 12 } }}>
        <Flex justify="space-between" gap={12} wrap style={{ marginBottom: 12 }}>
          <Segmented<Filter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: `Tất cả (${formatNumber(greetings.length)})` },
              { value: "draft", label: `Chờ gắn đơn (${formatNumber(count("draft"))})` },
              { value: "active", label: `Đã mở (${formatNumber(count("active"))})` },
              { value: "hidden", label: `Đã ẩn (${formatNumber(count("hidden"))})` },
            ]}
          />
          <Input.Search allowClear placeholder="Mã thiệp, tên, mã đơn…" value={query} onChange={(e) => setQuery(e.target.value)} style={{ width: phone ? "100%" : 260 }} />
        </Flex>
        <Table<Greeting>
          rowKey="id"
          dataSource={shown}
          rowSelection={{ selectedRowKeys: selected, onChange: (k) => setSelected(k as string[]) }}
          pagination={{ pageSize: 20, hideOnSinglePage: true, showTotal: (n) => `${formatNumber(n)} thiệp` }}
          locale={{ emptyText: <Empty description={greetings.length ? "Không có thiệp khớp bộ lọc" : "Chưa có thiệp nào"} /> }}
          showHeader={!phone}
          columns={
            phone
              ? [
                  {
                    title: "Thiệp",
                    key: "all",
                    render: (_, g) => (
                      <Flex vertical gap={8}>
                        {who(g)}
                        <Flex gap={8} align="center" wrap>
                          {state(g)}
                          {order(g)}
                          <span style={{ marginLeft: "auto" }}>{actions(g)}</span>
                        </Flex>
                      </Flex>
                    ),
                  },
                ]
              : [
                  { title: "Thiệp", key: "who", render: (_, g) => who(g) },
                  { title: "Đơn hàng", key: "order", width: 150, render: (_, g) => order(g) },
                  { title: "Trạng thái", key: "status", width: 150, render: (_, g) => state(g) },
                  { title: "Lượt xem", key: "views", width: 90, align: "right", render: (_, g) => (g.status === "draft" ? "–" : formatNumber(g.views)) },
                  { title: "", key: "actions", width: 110, render: (_, g) => actions(g) },
                ]
          }
        />
      </Card>

      {editing && <GreetingFormModal open greeting={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
      {attach && <AttachOrderModal key={attach.id} greeting={attach} onClose={() => setAttach(null)} />}
      <GreetingViewModal greeting={viewing} onClose={() => setViewing(null)} />
    </Flex>
  );
}
