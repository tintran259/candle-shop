import { CheckCircleFilled, SnippetsOutlined } from "@ant-design/icons";
import { App, Button, Col, Flex, Form, Input, Row, Segmented, Select, Typography, type FormInstance } from "antd";
import type { NamePath } from "antd/es/form/interface";
import { useEffect, useMemo, useRef, useState } from "react";
import { isComplete, KIND_HINT, KIND_LABEL, loadAdmin, unitsOf, type Admin, type AddressArea, type AddressKind, type Unit } from "@/lib/address/admin";
import { areaOf, compose, covers, detect, stripUnits } from "@/lib/address/detect";
import { words } from "@/lib/address/text";
import { readClipboard } from "@/lib/orders/paste";

type Admins = Partial<Record<AddressKind, Admin>>;
type Props = {
  id?: string;
  value?: string;
  onChange?: (v: string) => void;
  area?: AddressArea;
  areaNow: () => AddressArea | undefined;
  onArea: (a?: AddressArea) => void;
  placeholder?: string;
  maxLength?: number;
  label: string;
};

const KINDS: AddressKind[] = ["new", "old"];
const unitOptions = (units: Unit[] = []) => units.map((u) => ({ value: u.code, label: u.name, search: `${u.norm} ${u.flat}` }));
const filter = (input: string, o?: { search?: string }) => {
  const q = words(input);
  return !q || !!o?.search?.includes(q) || !!o?.search?.includes(q.replace(/ /g, ""));
};

// Ô địa chỉ (docs/pages/address.md): nhập / dán cả địa chỉ → tự nhận tỉnh, (quận / huyện), phường và điền vào các ô chọn (như SPX); hoặc chọn tay.
// Ô chữ chỉ giữ số nhà, tên đường: tên phường / quận / tỉnh nhận ra được cắt khỏi ô khi dán hoặc khi rời ô (gõ tay); chuỗi lưu luôn ghép từ phần đã cắt.
// Lựa chọn giữ nguyên khi chữ không còn tên (xóa "Hồ Chí Minh" không mất tỉnh); chỉ đổi khi chữ nhận ra tỉnh / phường khác, hoặc xóa trắng ô.
// Chuỗi lưu = chữ + tên phường / quận / tỉnh còn thiếu (compose). Mã hành chính đủ thì báo lên qua onArea
export function AddressInput({ id, value = "", onChange, area, areaNow, onArea, placeholder, maxLength = 200, label }: Props) {
  const { message } = App.useApp();
  const [admins, setAdmins] = useState<Admins>({});
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState(value);
  // Tỉnh / (quận) / phường đang chọn — tự nhận từ chữ hoặc chọn tay (picked)
  const [sel, setSel] = useState<Partial<AddressArea>>(area ?? { kind: "new" });
  const [picked, setPicked] = useState(!!area);
  // Bộ địa chỉ người dùng đã bấm (hoặc của mã đã lưu); trống = tự chọn theo chữ
  const [forced, setForced] = useState<AddressKind | undefined>(area?.kind);
  // Giá trị gần nhất đã biết — khác value tức là form đổi từ ngoài (chọn khách đã có, khôi phục nháp, mở đơn để sửa, Dán & nhập tự động)
  const [synced, setSynced] = useState(value);
  // Chờ tải danh mục để tách chữ đã có thành số nhà + lựa chọn
  const [pending, setPending] = useState(true);
  const ready = !!admins.new;

  // Chữ từ ngoài: lấy mã đã lưu hoặc tự nhận, ô chữ chỉ còn số nhà / tên đường; không tự sửa chuỗi của đơn (chỉ đổi khi người dùng sửa)
  const load = (v: string) => {
    const d = detect(admins, v);
    // Đọc mã thẳng từ form (areaNow): area (useWatch) còn là mã cũ một nhịp → đơn mới / khách khác sẽ dính tỉnh, phường của khách trước
    const now = v.trim() ? areaNow() : undefined;
    const saved = now && (!d?.province || d.guess || covers(now, areaOf(d))) ? now : undefined;
    // Mã vừa được điền từ ngoài (khác mã đang theo dõi) là tự điền, không phải chọn tay → không khóa bộ địa chỉ cho lần gõ / dán sau
    const chosen = !!saved && area?.kind === saved.kind && area.ward === saved.ward;
    const s = saved ?? (d?.province ? areaOf(d) : { kind: "new" as const });
    setSel(s);
    setPicked(chosen);
    setForced(chosen ? saved.kind : undefined);
    setText(stripUnits(admins[s.kind ?? "new"], v, s));
  };
  if (value !== synced) {
    setSynced(value);
    if (ready) load(value);
    else {
      const now = value.trim() ? areaNow() : undefined;
      setText(value);
      setSel(now ?? { kind: "new" });
      setPicked(!!now);
      setForced(now?.kind);
      setPending(true);
    }
  } else if (pending && ready) {
    setPending(false);
    load(value);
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

  const kind = sel.kind ?? "new";
  const admin = admins[kind];
  const switched = !forced && !picked && kind === "old" && !!sel.province;

  const emit = (t: string, s: Partial<AddressArea>) => {
    const next = compose(admins[s.kind ?? "new"], t, s);
    setSynced(next);
    onChange?.(next);
    onArea(isComplete(s) ? s : undefined);
  };

  // Chữ đã lưu (đơn cũ chưa có mã) nhận ra đủ tỉnh / phường và đã ghi đủ tên → báo mã, không tự sửa chữ của đơn
  const complete = !area && !picked && isComplete(sel) && compose(admin, value, sel) === value.trim() ? sel : undefined;
  const key = complete && `${complete.kind}-${complete.province}-${complete.district ?? ""}-${complete.ward}`;
  useEffect(() => {
    if (complete) onArea(complete);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ báo khi mã nhận được đổi
  }, [key]);

  // Gõ / dán: chữ nhận ra tỉnh / phường khác lựa chọn → theo chữ; không nhận ra gì → giữ lựa chọn; xóa trắng → bỏ lựa chọn
  const typed = (t: string, cut = false) => {
    const d = ready ? detect(admins, t, forced) : undefined;
    let s = sel;
    if (!t.trim()) s = { kind: forced ?? "new" };
    else if (d?.province && (!d.guess || (cut && !sel.province)) && !covers(sel, areaOf(d))) s = areaOf(d);
    if (s !== sel) {
      setSel(s);
      setPicked(false);
    }
    // Chuỗi lưu ghép gọn ngay khi gõ (số nhà + tên đủ); ô chữ giữ chữ đang gõ, dán thì gọn luôn
    const street = stripUnits(admins[s.kind ?? "new"], t, s);
    setText(cut ? street : t);
    emit(street, s);
  };

  // Rời ô: chỉ gọn ô chữ (chuỗi lưu đã gọn khi gõ) — không đổi giá trị form, bấm Tạo đơn / Lưu ngay sau đó không bị ghi lại
  const blur = () => setText(stripUnits(admin, text, sel));

  // Đổi lựa chọn: bỏ tên phường / quận / tỉnh cũ khỏi chữ rồi ghép tên mới
  const pick = (next: Partial<AddressArea>) => {
    const street = stripUnits(admin, text, sel);
    setText(street);
    setSel(next);
    setPicked(true);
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
        true,
      );
    else message.info("Trình duyệt chưa cho đọc bộ nhớ tạm — bấm vào ô địa chỉ rồi nhấn Ctrl + V (điện thoại: giữ ô → Dán).");
  };
  // Ctrl + V vào ô chữ: cắt tên ngay như nút Dán
  const pasted = useRef(false);

  // Đổi bộ địa chỉ: tự nhận lại trong bộ mới từ chuỗi đầy đủ hiện có
  const switchKind = (k: AddressKind) => {
    const d = ready ? detect(admins, value, k) : undefined;
    const s = d?.province ? areaOf(d) : { kind: k };
    const street = stripUnits(admin, text, sel);
    setForced(k);
    setPicked(false);
    setSel(s);
    setText(street);
    emit(street, s);
  };

  const { province, district, ward } = admin ? unitsOf(admin, sel) : {};
  const loading = !admin && !failed;
  const old = kind === "old";
  const span = old ? 8 : 12;
  // Chỉ dựng lại khi đổi tỉnh / quận, không phải mỗi phím gõ
  const provinces = useMemo(() => unitOptions(admin?.provinces), [admin]);
  const districts = useMemo(() => unitOptions(province?.districts), [province]);
  const wards = useMemo(() => unitOptions((old ? district : province)?.wards), [old, district, province]);

  return (
    <div className="address-input">
      <div className="address-input-head">
        <span className="address-input-hint">Gõ hoặc dán cả địa chỉ — tự điền tỉnh / phường</span>
        <Flex gap={8} align="center" wrap>
          <Button icon={<SnippetsOutlined />} onClick={paste} title="Dán từ bộ nhớ tạm và tự nhận tỉnh / phường">
            Dán
          </Button>
          {/* Cao bằng nút Dán (cỡ thường) */}
          <Segmented
            value={kind}
            onChange={(k) => switchKind(k as AddressKind)}
            options={KINDS.map((k) => ({ value: k, label: <span title={KIND_HINT[k]}>{KIND_LABEL[k]}</span> }))}
            aria-label="Bộ địa chỉ"
          />
        </Flex>
      </div>
      <Input.TextArea
        value={text}
        onChange={(e) => {
          typed(e.target.value, pasted.current);
          pasted.current = false;
        }}
        onPaste={() => (pasted.current = true)}
        onBlur={blur}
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
            options={provinces}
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
              options={districts}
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
            options={wards}
            onChange={(code?: number) => pick({ ...sel, ward: code })}
            style={{ width: "100%" }}
          />
        </Col>
      </Row>
      <div className="address-input-note" aria-live="polite">
        {failed && <Typography.Text type="danger">Không tải được danh sách tỉnh / phường — vẫn lưu được địa chỉ đã nhập.</Typography.Text>}
        {switched && <Typography.Text type="secondary">Địa chỉ có quận / huyện hoặc tỉnh cũ — đã chuyển sang {KIND_LABEL[kind].toLowerCase()}.</Typography.Text>}
        {!picked && ward && province && (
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
        <AddressInput label={label} area={area} areaNow={() => form.getFieldValue(areaName)} onArea={(a) => form.setFieldValue(areaName, a)} />
      </Form.Item>
      <Form.Item name={areaName} hidden noStyle>
        <Holder />
      </Form.Item>
    </>
  );
}
