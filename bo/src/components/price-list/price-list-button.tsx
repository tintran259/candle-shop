import { FilePdfOutlined, InboxOutlined, ShoppingOutlined } from "@ant-design/icons";
import { App, Button, Form, Grid, Input, InputNumber, Modal } from "antd";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { useCategories } from "@/hooks/use-categories";
import { useConcepts } from "@/hooks/use-concepts";
import { useInventory } from "@/hooks/use-inventory";
import { useProducts } from "@/hooks/use-products";
import { useSettings } from "@/hooks/use-settings";
import { formatMoney } from "@/lib/format";
import { categoryLabels } from "@/lib/inventory/stock";
import { materialCategories, type MaterialCategory } from "@/lib/inventory/types";
import { buildPriceList, DEFAULT_PHONE, instagramHandle, wholesaleOf, type PriceListOptions } from "@/lib/price-list";
import { ChipGroup, PercentPresets, SectionToggle } from "./price-list-fields";
import { DiscountRiskAlert, MaterialRiskAlert } from "./price-list-risk";

// Nhớ lựa chọn lần xuất trước trên trình duyệt này (tiện, không cần lưu DB). Đọc / ghi lỗi (chế độ riêng tư) thì dùng mặc định
const KEY = "bo-price-list-options";
const DEFAULTS: PriceListOptions = { title: "Bảng giá sỉ", discount: 20, products: true, materials: false, markup: 30, categories: ["wax", "vessel", "fragrance", "wick"], note: "" };
const load = (): PriceListOptions => {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return DEFAULTS;
  }
};

// Nút "Xuất bảng giá" + hộp chọn (docs/pages/price-list.md): ba khối Giá sỉ / Nội dung / Trình bày, chân hộp tóm tắt số dòng cạnh nút Tải PDF
export function PriceListButton() {
  const { message } = App.useApp();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form] = Form.useForm<PriceListOptions>();
  const values = Form.useWatch([], form) as PriceListOptions | undefined;
  const { products } = useProducts();
  const { categories } = useCategories();
  const { items: concepts } = useConcepts();
  const { materials } = useInventory();
  const { settings } = useSettings();
  const narrow = Grid.useBreakpoint().sm === false;

  // Nhóm nguyên liệu có giá nhập (nhóm không có thì không hiện)
  const groups = useMemo(() => {
    const m = new Map<MaterialCategory, number>();
    for (const x of materials) if (!x.draft && (x.unitCost ?? 0) > 0) m.set(x.category, (m.get(x.category) ?? 0) + 1);
    return materialCategories.filter((c) => m.get(c)).map((c) => ({ value: c, label: categoryLabels[c], count: m.get(c)! }));
  }, [materials]);
  const active = products.filter((p) => p.status === "active");
  const options = { ...DEFAULTS, ...values };
  const sections = useMemo(() => (values ? buildPriceList({ ...DEFAULTS, ...values }, { products, categories, concepts, materials }) : []), [values, products, categories, concepts, materials]);
  const rows = sections.reduce((n, s) => n + s.rows.length, 0);
  // Ví dụ trên một giá thật (sản phẩm đầu tiên đang bán), không có thì 100.000 ₫
  const sample = active[0]?.price ?? 100_000;

  const exportPdf = async () => {
    const v = { ...DEFAULTS, ...(await form.validateFields()) };
    const list = buildPriceList(v, { products, categories, concepts, materials });
    if (!list.length) return message.warning("Chưa có dòng nào để xuất — bật sản phẩm hoặc chọn nhóm nguyên liệu có giá.");
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch {
      /* trình duyệt chặn lưu: lần sau dùng mặc định */
    }
    setBusy(true);
    try {
      const { downloadPriceList } = await import("./price-list-export");
      await downloadPriceList({
        title: v.title.trim() || DEFAULTS.title,
        date: dayjs().format("DD/MM/YYYY"),
        discount: v.discount,
        note: v.note?.trim() || undefined,
        shop: {
          name: settings.sender.name || "2510 Candle",
          phone: settings.sender.phone || DEFAULT_PHONE,
          address: settings.sender.address || undefined,
          instagram: instagramHandle(settings.socials ?? []),
        },
        sections: list,
      });
      message.success("Đã tải file PDF bảng giá.");
      setOpen(false);
    } catch {
      message.error("Không tạo được file PDF, thử lại.");
    } finally {
      setBusy(false);
    }
  };

  const summary = rows ? `${rows} dòng · ${sections.map((s) => `${s.title.toLowerCase()} ${s.rows.length}`).join(", ")}` : "Chưa có dòng nào để xuất";

  return (
    <>
      <Button icon={<FilePdfOutlined />} onClick={() => setOpen(true)}>
        Xuất bảng giá
      </Button>
      <Modal
        open={open}
        title={
          <div>
            <div>Xuất bảng giá sỉ</div>
            <div className="pl-subtitle">File PDF dạng menu gửi khách sỉ / đại lý</div>
          </div>
        }
        onCancel={() => setOpen(false)}
        width={narrow ? "100%" : 600}
        destroyOnHidden
        // Giữa màn hình; nội dung cao hơn màn hình thì cuộn trong hộp (styles/price-list.css), tiêu đề + nút Tải PDF đứng yên
        centered
        className="pl-modal"
        footer={
          <div className="pl-footer">
            <span className={`pl-summary${rows ? "" : " is-empty"}`} role="status">
              {summary}
            </span>
            <Button onClick={() => setOpen(false)}>Hủy</Button>
            <Button type="primary" icon={<FilePdfOutlined />} loading={busy} disabled={rows === 0} onClick={exportPdf}>
              Tải PDF
            </Button>
          </div>
        }
      >
        <Form form={form} layout="vertical" initialValues={load()} requiredMark={false} className="pl-form">
          <section className="pl-block" aria-labelledby="pl-price">
            <h3 id="pl-price" className="pl-block-title">
              Giá sỉ
            </h3>
            <Form.Item label="Chiết khấu so với giá lẻ" required style={{ marginBottom: 8 }}>
              <div className="pl-percent">
                <Form.Item name="discount" noStyle rules={[{ required: true, message: "Nhập % chiết khấu." }]}>
                  <InputNumber min={0} max={90} precision={0} suffix="%" aria-label="Chiết khấu giá sỉ" style={{ width: 110 }} />
                </Form.Item>
                <Form.Item name="discount" noStyle>
                  <PercentPresets presets={[10, 15, 20, 25, 30]} label="Chọn nhanh chiết khấu" />
                </Form.Item>
              </div>
            </Form.Item>
            <p className="pl-example">
              Ví dụ: giá lẻ <b>{formatMoney(sample)}</b> → giá sỉ <b className="pl-accent">{formatMoney(wholesaleOf(sample, options.discount ?? 0))}</b>. Chỉ dùng cho file này, không đổi giá trên web.
            </p>
            {options.products && active.length > 0 && <DiscountRiskAlert products={products} materials={materials} discount={options.discount ?? 0} />}
          </section>

          <section className="pl-block" aria-labelledby="pl-content">
            <h3 id="pl-content" className="pl-block-title">
              Nội dung
            </h3>
            <div className="pl-toggles">
              <Form.Item name="products" noStyle>
                <SectionToggle icon={<ShoppingOutlined />} title="Nến thơm" hint={active.length ? `${active.length} sản phẩm đang bán` : "Chưa có sản phẩm đang bán"} disabled={!active.length} />
              </Form.Item>
              <Form.Item name="materials" noStyle>
                <SectionToggle icon={<InboxOutlined />} title="Nguyên liệu" hint={groups.length ? "Bán lại: giá nhập + % lời" : "Chưa có nguyên liệu có giá nhập"} disabled={!groups.length} />
              </Form.Item>
            </div>
            {options.materials && groups.length > 0 && (
              <div className="pl-materials">
                <Form.Item label="Lời trên giá nhập" required extra="File không ghi giá nhập và nguồn sỉ." style={{ marginBottom: 12 }}>
                  <div className="pl-percent">
                    <Form.Item name="markup" noStyle rules={[{ required: true, message: "Nhập % lời." }]}>
                      <InputNumber min={0} max={500} precision={0} suffix="%" aria-label="Lời trên giá nhập" style={{ width: 110 }} />
                    </Form.Item>
                    <Form.Item name="markup" noStyle>
                      <PercentPresets presets={[20, 30, 50, 100]} label="Chọn nhanh % lời" />
                    </Form.Item>
                  </div>
                </Form.Item>
                <MaterialRiskAlert
                  materials={materials}
                  categories={options.categories ?? []}
                  markup={options.markup ?? 0}
                  discount={options.discount ?? 0}
                  onMarkup={(n) => form.setFieldValue("markup", n)}
                />
                <Form.Item label="Nhóm nguyên liệu" extra="Chỉ hiện nhóm có nguyên liệu đã có giá nhập." style={{ marginBottom: 0 }}>
                  <Form.Item name="categories" noStyle>
                    <ChipGroup options={groups} label="Nhóm nguyên liệu" />
                  </Form.Item>
                </Form.Item>
              </div>
            )}
          </section>

          <section className="pl-block" aria-labelledby="pl-look">
            <h3 id="pl-look" className="pl-block-title">
              Trình bày
            </h3>
            <div className="pl-two">
              <Form.Item name="title" label="Tiêu đề" rules={[{ max: 80 }]}>
                <Input placeholder="Bảng giá sỉ" />
              </Form.Item>
              <Form.Item name="note" label="Điều kiện / ghi chú" rules={[{ max: 160 }]}>
                <Input placeholder="Vd: Đơn sỉ từ 10 sản phẩm" />
              </Form.Item>
            </div>
          </section>
        </Form>
      </Modal>
    </>
  );
}
