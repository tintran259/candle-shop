import { Alert, Button, Flex, Modal, Table, Tag, Typography } from "antd";
import { useState, type ReactNode } from "react";
import { useOrders } from "@/hooks/use-orders";
import { useProducts } from "@/hooks/use-products";
import { useSettings } from "@/hooks/use-settings";
import { formatMoney } from "@/lib/format";
import { parseOrderSheet, sheetCodes, type ImportOrder } from "@/lib/orders/import";
import type { OrderPage } from "@/lib/orders/filters";
import { api } from "@/lib/api";
import { REMOTE } from "@/lib/data-mode";
import { runImport, todayYmd, type ImportResult } from "@/lib/orders/import-run";
import { statusMeta } from "@/lib/orders/labels";
import { readXlsx } from "@/lib/xlsx-read";

// Nhập đơn từ Excel (docs/pages/orders.md#nhập-excel): chọn file → xem trước từng đơn (tạo mới / cập nhật / lỗi) → Nhập → kết quả từng đơn
const SHEET = "Thông tin";
const total = (o: ImportOrder) => o.lines.reduce((s, l) => s + l.price * l.quantity, 0) + o.shippingFee;

function Notes({ errors = [], warnings = [] }: { errors?: string[]; warnings?: string[] }) {
  if (!errors.length && !warnings.length) return null;
  return (
    <Flex vertical gap={2}>
      {errors.map((e) => (
        <Typography.Text key={e} type="danger" style={{ fontSize: 13 }}>
          {e}
        </Typography.Text>
      ))}
      {warnings.map((w) => (
        <Typography.Text key={w} type="warning" style={{ fontSize: 13 }}>
          {w}
        </Typography.Text>
      ))}
    </Flex>
  );
}

function Preview({ list }: { list: ImportOrder[] }) {
  return (
    <Table<ImportOrder>
      size="small"
      rowKey="row"
      pagination={false}
      scroll={{ x: 860, y: 420 }}
      dataSource={list}
      columns={[
        { title: "Dòng", dataIndex: "row", width: 56 },
        {
          title: "Làm gì",
          width: 130,
          render: (_, o) => (o.errors.length ? <Tag color="red">Lỗi — bỏ qua</Tag> : o.existing ? <Tag color="blue">Cập nhật {o.existing.code}</Tag> : <Tag color="green">Tạo mới</Tag>),
        },
        {
          title: "Khách",
          width: 170,
          render: (_, o) => (
            <Flex vertical>
              <span>{o.name ?? o.existing?.customer.name ?? "—"}</span>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {o.phone ?? o.existing?.customer.phone}
              </Typography.Text>
            </Flex>
          ),
        },
        { title: "Sản phẩm", width: 200, render: (_, o) => o.lines.map((l) => `${l.quantity} × ${l.name}`).join(", ") || "—" },
        { title: "Tổng", width: 110, align: "right", render: (_, o) => (o.lines.length ? formatMoney(total(o)) : "—") },
        { title: "Tới trạng thái", width: 130, render: (_, o) => (o.target ? <Tag color={statusMeta[o.target].color}>{statusMeta[o.target].label}</Tag> : "—") },
        { title: "Ghi chú", render: (_, o) => <Notes errors={o.errors} warnings={o.warnings} /> },
      ]}
    />
  );
}

const DONE: Record<ImportResult["action"], string> = { create: "Đã tạo", update: "Đã cập nhật", none: "Không đổi" };

function Results({ list }: { list: ImportResult[] }) {
  return (
    <Table<ImportResult>
      size="small"
      rowKey="row"
      pagination={false}
      scroll={{ x: 620, y: 420 }}
      dataSource={list}
      columns={[
        { title: "Dòng", dataIndex: "row", width: 56 },
        { title: "Mã đơn", dataIndex: "code", width: 130, render: (c?: string) => c ?? "—" },
        { title: "Kết quả", width: 120, render: (_, r) => (r.ok ? <Tag color={r.action === "none" ? "default" : "green"}>{DONE[r.action]}</Tag> : <Tag color="red">Lỗi</Tag>) },
        { title: "Trạng thái", width: 130, render: (_, r) => (r.status ? <Tag color={statusMeta[r.status].color}>{statusMeta[r.status].label}</Tag> : "—") },
        { title: "Ghi chú", render: (_, r) => (r.message ? <Notes {...(r.ok ? { warnings: [r.message] } : { errors: [r.message] })} /> : null) },
      ]}
    />
  );
}

// trigger: nút / mục menu mở hộp chọn file (máy tính: nút Nhập Excel; điện thoại: mục trong menu Excel)
export function OrderImport({ trigger }: { trigger: (open: () => void) => ReactNode }) {
  // Ô chọn file ẩn (callback ref vào state — gọi click từ nút / mục menu)
  const [input, setInput] = useState<HTMLInputElement | null>(null);
  const openPicker = () => input?.click();
  const ordersApi = useOrders();
  const { products } = useProducts();
  const { settings } = useSettings();
  const [file, setFile] = useState<string>();
  const [list, setList] = useState<ImportOrder[]>();
  const [error, setError] = useState<string>();
  const [results, setResults] = useState<ImportResult[]>();
  const [busy, setBusy] = useState(false);
  const close = () => {
    setFile(undefined);
    setList(undefined);
    setError(undefined);
    setResults(undefined);
  };

  const pick = async (f: File) => {
    close();
    setFile(f.name);
    try {
      const sheets = await readXlsx(await f.arrayBuffer());
      const sheet = sheets.find((s) => s.name === SHEET) ?? sheets.find((s) => !s.hidden);
      if (!sheet) throw new Error("File không có trang tính nào.");
      // Đơn có mã trong file: chế độ BE tải đúng các mã đó
      const codes = sheetCodes(sheet);
      const orders = !REMOTE ? ordersApi.orders : codes.length ? (await api<OrderPage>("GET", `/admin/orders/page?codes=${encodeURIComponent(codes.join(","))}&limit=5000`)).items : [];
      const parsed = parseOrderSheet(sheet, { products, carriers: settings.carriers, orders, depositPercent: settings.depositPercent, today: todayYmd() });
      if (!parsed.length) throw new Error("File chưa có đơn nào — điền từ dòng 2 (dưới dòng tiêu đề).");
      setList(parsed);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không đọc được file — chỉ nhận file .xlsx.");
    }
  };

  const run = async () => {
    if (!list) return;
    setBusy(true);
    try {
      setResults(await runImport(list, { settings, products, today: todayYmd() }, ordersApi));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nhập không thành công.");
    } finally {
      setBusy(false);
    }
  };

  const valid = list?.filter((o) => !o.errors.length) ?? [];
  const count = (f: (o: ImportOrder) => boolean) => list?.filter(f).length ?? 0;
  const failed = results?.filter((r) => !r.ok).length ?? 0;
  const footer = results ? (
    <Button type="primary" onClick={close}>
      Đóng
    </Button>
  ) : (
    <Flex gap={8} justify="flex-end" wrap>
      <Button onClick={close}>Hủy</Button>
      {list && (
        <Button type="primary" disabled={!valid.length} loading={busy} onClick={() => void run()}>
          Nhập {valid.length} đơn
        </Button>
      )}
    </Flex>
  );

  return (
    <>
      <input
        ref={setInput}
        type="file"
        hidden
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        aria-label="Chọn file Excel đơn hàng"
        onChange={(e) => {
          const f = e.target.files?.[0];
          // Chọn lại cùng file vẫn nhận
          e.target.value = "";
          if (f) void pick(f);
        }}
      />
      {trigger(openPicker)}
      <Modal open={!!file} title={`Nhập đơn từ Excel — ${file ?? ""}`} width={1040} onCancel={busy ? undefined : close} closable={!busy} maskClosable={false} footer={footer} destroyOnHidden>
        <Flex vertical gap={12}>
          {error && <Alert type="error" showIcon title={error} />}
          {list && !results && (
            <>
              <Alert
                type={count((o) => !!o.errors.length) ? "warning" : "info"}
                showIcon
                title={`${count((o) => !o.errors.length && !o.existing)} đơn mới · ${count((o) => !o.errors.length && !!o.existing)} đơn cập nhật · ${count((o) => !!o.errors.length)} đơn lỗi (bỏ qua)`}
                description="Đơn mới đi như Tạo đơn (giữ / trừ Kho, ghi thu tiền) rồi chuyển bước tới Trạng thái đơn trong file. Đơn có Mã đơn được cập nhật thông tin và chỉ chuyển bước tiến, không lùi."
              />
              <Preview list={list} />
            </>
          )}
          {results && (
            <>
              <Alert
                type={failed ? "warning" : "success"}
                showIcon
                title={`Đã nhập ${results.length - failed}/${results.length} đơn${failed ? ` · ${failed} đơn lỗi` : ""}`}
                description="Xuất Excel lại để có Mã đơn — lần sau sửa file và nhập lại sẽ cập nhật đúng đơn."
              />
              <Results list={results} />
            </>
          )}
        </Flex>
      </Modal>
    </>
  );
}
