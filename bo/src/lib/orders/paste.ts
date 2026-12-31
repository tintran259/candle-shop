// "Dán & nhập tự động" (docs/pages/address.md#dán--nhập-tự-động): tách tên, SĐT, email, kênh đặt, địa chỉ, ghi chú từ tin nhắn khách dán vào
// (chép từ Zalo / Facebook, có nhãn "Tên:", "SĐT:", "Đ/c:" hoặc không). Nhận dạng theo quy tắc (paste-rules.ts), không gọi dịch vụ ngoài.
// Thứ tự: chuẩn hóa → nhãn → SĐT / email / link → địa chỉ (cắt sau tên tỉnh, phường cuối cùng) → tên (đoạn gần SĐT nhất) → phần dư vào ghi chú
import type { Admin, AddressKind } from "@/lib/address/admin";
import { cutAfterUnits, detect, oldDistrict } from "@/lib/address/detect";
import type { OrderChannel } from "@/lib/orders/create";
import {
  ADDRESS_LEAD,
  addressWord,
  channelOf,
  clean,
  EMAIL,
  FOR_NAME,
  flat,
  GREETING,
  isFiller,
  LEAD_IN,
  LINKS,
  looksName,
  ORDER_LINE,
  PARTICLE,
  PHONE,
  PHONES,
  REQUEST,
  SENTENCE,
  SHIP_TO,
  splitLabels,
  THANKS,
} from "@/lib/orders/paste-rules";

export type PastedCustomer = { name?: string; phone?: string; email?: string; channel?: OrderChannel; address?: string; note?: string; greetingCode?: string };

// Mã thiệp lời chúc (docs/pages/greetings.md) trong tin: link /thiep/<mã> hoặc /loi-chuc/sua/<mã>, "Mã thiệp: K7QM 2X9P", hoặc dạng K7QM-2X9P
// (bảng chữ không có I / O / 0 / 1, phải có cả chữ lẫn số). Lấy mã ra khỏi tin để không lẫn vào địa chỉ / ghi chú
const CODE_CHARS = "[A-HJ-NP-Za-hj-np-z2-9]";
const CARD_CODE = [
  new RegExp(`https?://\\S*/(?:thiep|loi-chuc/sua)/(${CODE_CHARS}{4}-?${CODE_CHARS}{4})\\S*`, "u"),
  new RegExp(`m[aã] thi[eệ]p\\s*[:：]?\\s*(${CODE_CHARS}{4}[-\\s]?${CODE_CHARS}{4})(?!\\w)`, "iu"),
  new RegExp(`(?<![\\w-])(${CODE_CHARS}{4}-${CODE_CHARS}{4})(?![\\w-])`, "u"),
];
function takeGreetingCode(text: string) {
  for (const re of CARD_CODE) {
    const m = text.match(re);
    const code = m?.[1].replace(/[-\s]/g, "").toUpperCase();
    if (m && code && /\d/.test(code) && /[A-Z]/.test(code)) return { code: `${code.slice(0, 4)}-${code.slice(4)}`, rest: text.replace(m[0], "\n") };
  }
  return { rest: text };
}
// phones: mọi số trong tin (từ 2 số thì cho chọn); check: ô chưa chắc, kèm lý do để hiện "cần kiểm tra"
export type Pasted = { values: PastedCustomer; phones: string[]; check: Partial<Record<keyof PastedCustomer, string>> };
type Admins = Partial<Record<AddressKind, Admin>>;

// Tin dài hơn (dán nhầm cả đoạn chat) thì chỉ đọc phần đầu, giữ việc dán luôn nhẹ
export const MAX_TEXT = 3000;
// Chỗ của SĐT chính trong tin, để tìm tên ở gần
const HERE = "\u0001";

// "0944.889.900" / "+84 944 889 900" → "0944 889 900"
export function formatPhone(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("84") && d.length >= 11) d = `0${d.slice(2).replace(/^0/, "")}`;
  return d.length === 10 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : d;
}

const normalize = (s: string) =>
  s
    .slice(0, MAX_TEXT)
    .normalize("NFC")
    .replace(/[\u200b-\u200d\ufeff]/g, "")
    .replaceAll(HERE, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ");

// kind: address = có số nhà / từ địa chỉ; ask = đặt hàng, lời dặn (vào ghi chú); text = còn lại (có thể là tên)
type Seg = { text: string; kind: "address" | "ask" | "text"; newLine: boolean };

function segment(text: string, newLine: boolean): Seg[] {
  const s = clean(text.slice(flat(text).match(GREETING)?.[0].length ?? 0));
  const f = flat(s);
  if (!s || THANKS.test(f) || isFiller(s)) return [];
  const to = f.match(SHIP_TO);
  if (to) return [...segment(s.slice(0, to.index), newLine), ...segment(s.slice(to.index! + to[0].length), false)];
  // Chỉ nhắc kênh đặt ("Khách zalo")
  if (channelOf(s) && s.split(" ").length <= 3 && !/\d/.test(s)) return [];
  const kind = ORDER_LINE.test(f) || REQUEST.test(f) ? "ask" : /\d/.test(s) || addressWord(s) >= 0 ? "address" : "text";
  return [{ text: s, kind, newLine }];
}

// Chia phần không nhãn thành đoạn theo dòng, dấu phẩy, " - ", " | ", ";" và chỗ của SĐT; at = vị trí SĐT chính giữa các đoạn
function segments(body: string) {
  const list: Seg[] = [];
  let at = -1;
  for (const line of body.replace(FOR_NAME, "\n").split("\n"))
    line.split(HERE).forEach((part, i) => {
      if (i && at < 0) at = list.length;
      part
        .replace(SENTENCE, ", ")
        // "/" chỉ là dấu ngăn khi kề một chữ dài ("Mai Uyên/…", "…/Bến Nghé"), không phải "12/5", "K12/5"
        .split(/[,;|]|\s[-–]\s|(?<=\p{L}{2}\s?)\/|\/(?=\s?\p{L}{2})/u)
        .forEach((p, k) => list.push(...segment(p, !i && !k)));
    });
  return { list, at };
}

// Chỗ bắt đầu địa chỉ trong một đoạn ("Lê Hoàng Nam 25 Hàng Bạc"): số nhà hoặc từ địa chỉ đầu tiên
function addressStart(s: string) {
  const at = [s.search(/(?<!\S)\S*\d/), addressWord(s)].filter((i) => i >= 0);
  return at.length ? Math.min(...at) : -1;
}

// Cắt ngay sau tên tỉnh / phường cuối cùng: "Đà Lạt nha shop" → "Đà Lạt" + "nha shop". Không nhận ra tỉnh thì chỉ bỏ lời đệm cuối câu
function cutAddress(admins: Admins, raw: string) {
  const text = raw.replace(ADDRESS_LEAD, "");
  const cut = cutAfterUnits(admins, text);
  return cut ? { address: clean(cut.address), rest: clean(cut.rest) } : { address: clean(text.replace(PARTICLE, "")), rest: "" };
}

// "Dĩ An" + "Bình Dương": đoạn sau là tỉnh, đoạn trước là phường / quận của tỉnh đó
function isUnitPair(admins: Admins, a: string, b: string) {
  if (!detect(admins, b)?.province) return false;
  const d = detect(admins, `${a}, ${b}`);
  return [d?.ward, d?.district].some((u) => !!u && (flat(a) === u.core || flat(a) === u.norm));
}

// Lấy đoạn địa chỉ ra khỏi danh sách; phần thừa trả lại danh sách để đọc tiếp thành tên / ghi chú
function takeAddress(admins: Admins, list: Seg[], at: number) {
  let from = list.findIndex((s) => s.kind === "address");
  // Không có số nhà, từ địa chỉ: hai đoạn liền nhau là phường / quận rồi tỉnh ("Dĩ An, Bình Dương"), hoặc đoạn dài có tên tỉnh
  if (from < 0) from = list.findIndex((s, i) => s.kind === "text" && list[i + 1]?.kind === "text" && i + 1 !== at && isUnitPair(admins, s.text, list[i + 1].text));
  if (from < 0) from = list.findIndex((s) => s.kind === "text" && !!detect(admins, s.text)?.province && !looksName(s.text));
  if (from < 0) return undefined;
  const start = Math.max(0, addressStart(list[from].text));
  const before = clean(list[from].text.slice(0, start));
  const parts = [list[from].text.slice(start)];
  let to = from + 1;
  for (; to < list.length; to++) {
    const s = list[to];
    if (s.kind === "ask" || (to === at && s.kind !== "address")) break;
    // Dòng mới không giống địa chỉ (thường là tên): dừng khi đã đủ tỉnh, hoặc không phải tên phường / tỉnh
    if (s.newLine && s.kind === "text" && (detect(admins, parts.join(", "))?.province || !detect(admins, `${parts.join(", ")}, ${s.text}`)?.province)) break;
    parts.push(s.text);
  }
  const { address, rest } = cutAddress(admins, parts.join(", "));
  const extra = rest.split(/,\s*/).flatMap((p) => segment(p, false));
  const head: Seg[] = before ? segment(before, false) : [];
  list.splice(from, to - from, ...head, ...extra);
  return { address, before: head[0], shift: from < at ? head.length + extra.length - (to - from) : 0 };
}

// Bỏ "ship cho", "mình tên"…; "chị Hồng Nhung" (xưng hô viết thường, tên viết hoa) → "Hồng Nhung". "Anh Thư" có thể là tên thật → giữ, nhắc kiểm tra
function tidyName(raw: string): { name: string; doubt?: string } {
  const s = clean(
    raw
      .slice(flat(raw).match(LEAD_IN)?.[0].length ?? 0)
      .replace(PARTICLE, "")
      .replace(/[\s.]+$/, ""),
  );
  const title = s.match(/^(anh|chị|chi|em|bạn|cô|chú|c|a)\s+(?=\p{Lu})/u);
  if (title) return { name: s.slice(title[0].length) };
  return { name: s, doubt: /^(?:anh|chi|co|chu)\s/.test(flat(s)) ? "Có thể là xưng hô" : undefined };
}

export function parseCustomer(text: string, admins: Admins = {}): Pasted {
  const v: PastedCustomer = {};
  const check: Pasted["check"] = {};
  const phones: string[] = [];
  const notes: string[] = [];
  const addPhones = (s: string) => (s.match(PHONES) ?? []).map(formatPhone).forEach((p) => !phones.includes(p) && phones.push(p));
  const greeting = takeGreetingCode(normalize(text));
  v.greetingCode = greeting.code;
  const source = greeting.rest;
  v.channel = channelOf(source);

  let body = "";
  const push = (s: string) => (body += `${s}\n`);
  // Link (trang cá nhân) để vào ghi chú, không lẫn vào địa chỉ
  const plain = source.replace(LINKS, (link) => (notes.push(link), "\n"));
  // "Người đặt" chỉ là người khác khi tin có cả "Người nhận"
  const twoPeople = /\bnguoi nhan\b/.test(flat(plain));

  // 1. Nhãn. Giá trị có thể kèm phần khác không nhãn ("Tên: Lan - 0900… - 12 Lê Lợi"): lấy đúng phần của nhãn, còn lại đọc tiếp
  for (const line of plain.split("\n"))
    for (const { label, text: t } of splitLabels(line.trim())) {
      const phone = t.match(PHONE)?.[0];
      if (label === "sender" && twoPeople) {
        notes.push(`Người đặt: ${t}`);
        continue;
      }
      if (label === "name" || label === "sender") {
        const cut = [t.search(/\s[-–|]\s|[,;]/), t.search(SENTENCE), t.search(/\(?[+\d]/)].filter((i) => i > 0).sort((a, b) => a - b)[0] ?? t.length;
        v.name ??= clean(t.slice(0, cut));
        // SĐT đi liền tên người nhận là số giao hàng
        if (phone) v.phone ??= formatPhone(phone);
        push(t.slice(cut));
      } else if (label === "phone" && phone) {
        v.phone ??= formatPhone(phone);
        push(t);
      } else if (label === "address" && !v.address) {
        const { address, rest } = cutAddress(admins, clean(t.replace(PHONES, " ").replace(EMAIL, " ").replace(SENTENCE, ", ")));
        v.address = address;
        push([t.match(PHONE)?.[0], t.match(EMAIL)?.[0], rest].filter(Boolean).join("\n"));
      } else if (label === "channel") v.channel = channelOf(t) ?? v.channel;
      else if (label === "note") notes.push(t);
      else push(t);
    }

  // 2. SĐT, email trong phần còn lại
  addPhones(body);
  addPhones(plain);
  v.phone ??= phones[0];
  v.email = body.match(EMAIL)?.[0];
  if (v.email) body = body.replace(v.email, "\n");
  body = body.replace(PHONES, (p) => (formatPhone(p) === v.phone ? HERE : "\n"));

  // 3. Địa chỉ. Nhãn địa chỉ chưa có tỉnh thì ghép các dòng phường / tỉnh viết tiếp bên dưới
  const { list, at: found } = segments(body);
  let at = found;
  let before: Seg | undefined;
  if (!v.address || !detect(admins, v.address)?.province) {
    const got = takeAddress(admins, list, at);
    if (got) {
      v.address = [v.address, got.address].filter(Boolean).join(", ");
      before = got.before;
      at += got.shift;
    }
  }

  // 4. Tên: đoạn giống tên, gần SĐT nhất (không có SĐT thì đoạn đầu tiên)
  if (!v.name) {
    const near = (i: number) => (at < 0 ? i : i < at ? at - 1 - i : i - at + 0.5);
    const names = list
      .map((s, i) => ({ s, i, ...tidyName(s.text) }))
      .filter((x) => x.s.kind === "text" && looksName(x.name))
      .sort((a, b) => near(a.i) - near(b.i));
    const pick = names[0];
    if (pick) {
      v.name = pick.name;
      check.name = pick.doubt;
      list.splice(list.indexOf(pick.s), 1);
    }
  } else {
    const { name, doubt } = tidyName(v.name);
    v.name = name || v.name;
    check.name = doubt;
  }
  // Chữ đứng trước số nhà mà không phải tên ("Sunrise City 25 Nguyễn Hữu Thọ") thuộc về địa chỉ
  if (before?.kind === "text" && list.includes(before) && v.address && !LEAD_IN.test(`${flat(before.text)} `)) {
    v.address = `${before.text} ${v.address}`;
    list.splice(list.indexOf(before), 1);
  }

  // 5. Phần dư vào ghi chú, không bỏ âm thầm
  v.note = [...list.map((s) => s.text), ...notes].join(", ") || undefined;
  if (phones.length > 1) check.phone = "Tin có nhiều số, chọn số nhận hàng";
  if (v.address && (admins.new || admins.old)) {
    const d = detect(admins, v.address);
    if (!d?.province) check.address = "Chưa thấy tỉnh / thành";
    else if (!d.ward) check.address = "Chưa thấy phường / xã";
    else if (oldDistrict(admins, d, v.address)) check.address = `${d.ward.name} trùng tên quận / huyện cũ, xem lại phường`;
  }
  const kept = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, x]) => x)) as T;
  return { values: kept(v), phones, check: kept(check) };
}

// Đọc bộ nhớ tạm (trình duyệt hỏi quyền; Firefox / trang http không có) — không được thì trả chuỗi rỗng
export const readClipboard = () => (navigator.clipboard?.readText ? navigator.clipboard.readText().catch(() => "") : Promise.resolve(""));
