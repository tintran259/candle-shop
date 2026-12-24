import { Alert, Button, Flex, Modal } from "antd";
import { useState, type ReactNode } from "react";
import { ImportPreview, ImportResults } from "@/components/orders/order-import-list";
import { useOrders } from "@/hooks/use-orders";
import { useProducts } from "@/hooks/use-products";
import { useSettings } from "@/hooks/use-settings";
import { parseOrderSheet, sheetCodes, type ImportOrder } from "@/lib/orders/import";
import type { OrderPage } from "@/lib/orders/filters";
import { api } from "@/lib/api";
import { REMOTE } from "@/lib/data-mode";
import { runImport, todayYmd, type ImportResult } from "@/lib/orders/import-run";
import { readXlsx } from "@/lib/xlsx-read";

// Nhập đơn từ Excel (docs/pages/orders.md#nhập-excel): chọn file → xem trước từng đơn (tạo mới / cập nhật / lỗi) → Nhập → kết quả từng đơn
const SHEET = "Thông tin";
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
              <ImportPreview list={list} />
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
              <ImportResults list={results} />
            </>
          )}
        </Flex>
      </Modal>
    </>
  );
}
