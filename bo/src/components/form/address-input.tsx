import { CheckCircleFilled, SnippetsOutlined } from "@ant-design/icons";
import { App, Button, Col, Flex, Form, Input, Row, Segmented, Select, Typography, type FormInstance } from "antd";
import type { NamePath } from "antd/es/form/interface";
import { useEffect, useMemo, useState } from "react";
import { isComplete, KIND_HINT, KIND_LABEL, loadAdmin, unitsOf, type Admin, type AddressArea, type AddressKind, type Unit } from "@/lib/address/admin";
import { areaOf, compose, detect, stripUnits } from "@/lib/address/detect";
import { words } from "@/lib/address/text";
import { readClipboard } from "@/lib/orders/paste";

type Admins = Partial<Record<AddressKind, Admin>>;
type Props = { id?: string; value?: string; onChange?: (v: string) => void; area?: AddressArea; onArea: (a?: AddressArea) => void; placeholder?: string; maxLength?: number; label: string };

const KINDS: AddressKind[] = ["new", "old"];
const unitOptions = (units: Unit[] = []) => units.map((u) => ({ value: u.code, label: u.name, search: `${u.norm} ${u.flat}` }));
const filter = (input: string, o?: { search?: string }) => {
  const q = words(input);
  return !q || !!o?.search?.includes(q) || !!o?.search?.includes(q.replace(/ /g, ""));
};

// Ô địa chỉ (docs/pages/address.md): nhập / dán cả địa chỉ → tự nhận tỉnh, (quận / huyện), phường và điền vào các ô chọn (như SPX); hoặc chọn tay.
// Chuỗi lưu = chữ đã nhập + tên phường / quận / tỉnh còn thiếu (compose). Mã hành chính đủ thì báo lên qua onArea
export function AddressInput({ id, value = "", onChange, area, onArea, placeholder, maxLength = 200, label }: Props) {
  const { message } = App.useApp();
  const [admins, setAdmins] = useState<Admins>({});
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState(value);
  // Lựa chọn tay (hoặc mã đã lưu); null = tự nhận từ chữ
  const [manual, setManual] = useState<Partial<AddressArea> | null>(area ?? null);
  // Bộ địa chỉ người dùng đã bấm (hoặc của mã đã lưu); trống = tự chọn theo chữ
  const [forced, setForced] = useState<AddressKind | undefined>(area?.kind);
  // Giá trị gần nhất đã biết — khác value tức là form đổi từ ngoài (chọn khách đã có, khôi phục nháp, mở đơn để sửa)
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    setSynced(value);
    setText(value);
    setManual(area ?? null);
    setForced(area?.kind);
  }

  useEffect(() => {
    let live = true;
    Promise.all(KINDS.map(loadAdmin))
      .then(([n, o]) => live && setAdmins({ new: n, old: o }))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const autoArea = (t: string, k = forced): Partial<AddressArea> => {
    const d = admins.new ? detect(admins, t, k) : undefined;
    return d?.province ? areaOf(d) : { kind: k ?? "new" };
  };
  const auto = useMemo(() => (admins.new && !manual ? detect(admins, text, forced) : undefined), [admins, manual, text, forced]);
  const sel: Partial<AddressArea> = manual ?? (auto?.province ? areaOf(auto) : { kind: forced ?? "new" });
  const kind = sel.kind ?? "new";
  const admin = admins[kind];
  const switched = !forced && !manual && auto?.kind === "old" && !!auto.province;

  const emit = (t: string, s: Partial<AddressArea>) => {
    const next = compose(admins[s.kind ?? "new"], t, s);
    setSynced(next);
    onChange?.(next);
    onArea(isComplete(s) ? s : undefined);
  };

  // Chữ đã lưu (đơn cũ chưa có mã) nhận ra đủ tỉnh / phường và đã ghi đủ tên → báo mã, không tự sửa chữ của đơn
  const complete = !area && isComplete(sel) && compose(admin, value, sel) === value.trim() ? sel : undefined;
  const key = complete && `${complete.kind}-${complete.province}-${complete.district ?? ""}-${complete.ward}`;
  useEffect(() => {
    if (complete) onArea(complete);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ báo khi mã nhận được đổi
  }, [key]);

  const typed = (t: string) => {
    let m = manual;
    // Đang chọn tay mà chữ mới nhận ra tỉnh khác / có phường → theo chữ (như SPX)
    if (m) {
      const d = admins.new ? detect(admins, t, forced) : undefined;
      if (d?.province && (d.province.code !== m.province || d.ward)) m = null;
    }
    setText(t);
    setManual(m);
    emit(t, m ?? autoArea(t));
  };

  // Đổi lựa chọn: bỏ tên phường / quận / tỉnh cũ khỏi chữ rồi ghép tên mới
  const pick = (next: Partial<AddressArea>) => {
    const street = stripUnits(admin, text, sel);
    setText(street);
    setManual(next);
    emit(street, next);
  };

  // Nút Dán: lấy chữ trong bộ nhớ tạm thay cho ô chữ rồi tự nhận như khi gõ
  const paste = async () => {
    const t = await readClipboard();
    if (t.trim())
      typed(
        t
          .trim()
          .replace(/\s*\n\s*/g, ", ")
          .slice(0, maxLength),
      );
    else message.info("Trình duyệt chưa cho đọc bộ nhớ tạm — bấm vào ô địa chỉ rồi nhấn Ctrl + V (điện thoại: giữ ô → Dán).");
  };

  const switchKind = (k: AddressKind) => {
    const street = stripUnits(admin, text, sel);
    setForced(k);
    setManual(null);
    setText(street);
    emit(street, autoArea(street, k));
  };

  const { province, district, ward } = admin ? unitsOf(admin, sel) : {};
  const loading = !admin && !failed;
  const old = kind === "old";
  const span = old ? 8 : 12;

  return (
    <div className="address-input">
      <div className="address-input-head">
        <span className="address-input-hint">Gõ hoặc dán cả địa chỉ — tự điền tỉnh / phường</span>
        <Flex gap={8} align="center" wrap>
          <Button size="small" icon={<SnippetsOutlined />} onClick={paste} title="Dán từ bộ nhớ tạm và tự nhận tỉnh / phường">
            Dán
          </Button>
          <Segmented
            size="small"
            value={kind}
            onChange={(k) => switchKind(k as AddressKind)}
            options={KINDS.map((k) => ({ value: k, label: <span title={KIND_HINT[k]}>{KIND_LABEL[k]}</span> }))}
            aria-label="Bộ địa chỉ"
          />
        </Flex>
      </div>
      <Input.TextArea
        value={text}
        onChange={(e) => typed(e.target.value)}
        autoSize={{ minRows: 1, maxRows: 3 }}
        maxLength={maxLength}
        placeholder={placeholder ?? "VD: 12 Lê Lợi, Phường Bến Thành, TP.HCM"}
        id={id}
        aria-label={label}
      />
      <Row gutter={[8, 8]} style={{ marginTop: 8 }}>
        <Col xs={24} sm={span}>
          <Select
            showSearch
            filterOption={filter}
            allowClear
            loading={loading}
            placeholder="Tỉnh / Thành phố"
            aria-label="Tỉnh / Thành phố"
            value={province?.code}
            options={unitOptions(admin?.provinces)}
            onChange={(code?: number) => pick({ kind, province: code })}
            style={{ width: "100%" }}
          />
        </Col>
        {old && (
          <Col xs={24} sm={span}>
            <Select
              showSearch
              filterOption={filter}
              allowClear
              disabled={!province}
              placeholder="Quận / Huyện"
              aria-label="Quận / Huyện"
              value={district?.code}
              options={unitOptions(province?.districts)}
              onChange={(code?: number) => pick({ kind, province: sel.province, district: code })}
              style={{ width: "100%" }}
            />
          </Col>
        )}
        <Col xs={24} sm={span}>
          <Select
            showSearch
            filterOption={filter}
            allowClear
            disabled={!province || (old && !district)}
            placeholder={old ? "Phường / Xã / Thị trấn" : "Phường / Xã / Đặc khu"}
            aria-label="Phường / Xã"
            status={province && !ward ? "warning" : undefined}
            value={ward?.code}
            options={unitOptions((old ? district : province)?.wards)}
            onChange={(code?: number) => pick({ ...sel, ward: code })}
            style={{ width: "100%" }}
          />
        </Col>
      </Row>
      <div className="address-input-note" aria-live="polite">
        {failed && <Typography.Text type="danger">Không tải được danh sách tỉnh / phường — vẫn lưu được địa chỉ đã nhập.</Typography.Text>}
        {switched && <Typography.Text type="secondary">Địa chỉ có quận / huyện hoặc tỉnh cũ — đã chuyển sang {KIND_LABEL[kind].toLowerCase()}.</Typography.Text>}
        {!manual && ward && province && (
          <Typography.Text type="success">
            <CheckCircleFilled aria-hidden /> Đã tự nhận:{" "}
            {[ward, district, province]
              .filter((u) => !!u)
              .map((u) => u!.name)
              .join(", ")}
          </Typography.Text>
        )}
        {province && !ward && <Typography.Text type="warning">Chọn {old && !district ? "quận / huyện và " : ""}phường / xã để giao đúng.</Typography.Text>}
        {value.trim() !== text.trim() && <Typography.Text type="secondary">Sẽ lưu: {value}</Typography.Text>}
      </div>
    </div>
  );
}

const Holder = () => null;

// Dùng trong antd Form: name giữ chuỗi địa chỉ, areaName giữ mã hành chính (ẩn)
export function AddressField({
  form,
  name,
  areaName,
  label,
  required,
  style,
}: {
  form: FormInstance;
  name: NamePath;
  areaName: NamePath;
  label: string;
  required?: string;
  style?: React.CSSProperties;
}) {
  const area = Form.useWatch(areaName, form) as AddressArea | undefined;
  return (
    <>
      <Form.Item name={name} label={label} rules={required ? [{ required: true, whitespace: true, message: required }] : []} style={style}>
        <AddressInput label={label} area={area} onArea={(a) => form.setFieldValue(areaName, a)} />
      </Form.Item>
      <Form.Item name={areaName} hidden noStyle>
        <Holder />
      </Form.Item>
    </>
  );
}
