// Tự nhận tỉnh / (quận, huyện) / phường từ ô địa chỉ khách nhập (docs/pages/address.md#tự-nhận-địa-chỉ), như ô địa chỉ của SPX:
// so tên đầy đủ ("phường bến thành"), tên không có loại đơn vị khi đứng riêng một đoạn ("…, Bến Thành, …"), tên nhiều chữ nằm giữa câu, tên viết tắt tỉnh.
// Ưu tiên khớp chắc hơn, rồi đoạn nằm sau (địa chỉ viết từ nhỏ tới lớn), rồi tên dài hơn. Địa chỉ có quận / huyện (hoặc tỉnh cũ đã sáp nhập) → địa chỉ cũ
import { isComplete, unitsOf, type Admin, type AddressArea, type AddressKind, type District, type Province, type Unit, type Ward } from "@/lib/address/admin";
import { expand, prepare, words, type Prepared } from "@/lib/address/text";

type Hit<T> = { unit: T; score: number; pos: number; end: number };
type Span = [number, number];

const FULL = 3;
const SEGMENT = 2.5;
const LOOSE = 1.5;
// Chữ đứng ngay trước tên cho biết đó là tên đường / chợ, không phải phường: số nhà ("88 Láng Hạ"), "đường", "phố", "chợ"…
const STREET = /(?:(?<!(?:phuong|quan)) \d+[a-z]?| duong|(?<!thanh) pho| cho| cau| hem| ngo)$/;

function best<T extends Unit>(units: T[], t: Prepared, o: { loose: boolean; exclude?: Span; aliases?: (u: T) => string[] }): Hit<T> | undefined {
  let top: Hit<T> | undefined;
  const take = (h: Hit<T>) => {
    if (o.exclude && h.pos < o.exclude[1] && h.end > o.exclude[0] && h.score < FULL) return;
    if (!top || h.score > top.score || (h.score === top.score && (h.pos > top.pos || (h.pos === top.pos && h.unit.norm.length > top.unit.norm.length)))) top = h;
  };
  for (const u of units) {
    const full = t.joined.lastIndexOf(` ${u.norm} `);
    if (full >= 0) take({ unit: u, score: FULL, pos: full, end: full + u.norm.length + 1 });
    // Tên không xuất hiện (kể cả viết liền) thì bỏ qua ngay — hầu hết phường dừng ở đây
    const aliases = o.aliases?.(u) ?? [];
    for (let n = -1; n < aliases.length; n++) {
      const name = n < 0 ? u.core : aliases[n];
      if (name.length < 2 || (n < 0 && !Number.isNaN(Number(name)))) continue;
      const flat = n < 0 ? u.flat : name.replace(/ /g, "");
      for (let i = t.segments.length - 1; i >= 0; i--) {
        const s = t.segments[i];
        if (t.flats[i] === flat) {
          take({ unit: u, score: SEGMENT, pos: t.starts[i], end: t.starts[i] + s.length });
          break;
        }
      }
      // Tên nhiều chữ nằm giữa câu ("123 Lê Lợi Bến Thành Hồ Chí Minh")
      if (o.loose && name.includes(" ") && name.length >= 5) {
        const at = t.joined.lastIndexOf(` ${name} `);
        // Đường Điện Biên Phủ không phải tỉnh Điện Biên
        if (name === "dien bien" && t.joined.startsWith(" phu ", at + name.length + 1)) continue;
        if (at >= 0 && (o.aliases || !STREET.test(t.joined.slice(0, at)))) take({ unit: u, score: LOOSE, pos: at, end: at + name.length + 1 });
      }
    }
  }
  return top;
}

const span = (h?: Hit<Unit>): Span | undefined => (h ? [h.pos, h.end] : undefined);
const provinceAliases = (p: Province) => p.aliases;

// Không thấy tên tỉnh: tìm phường ghi đủ loại ("phường bến thành") trên cả nước — chỉ nhận khi mọi kết quả cùng một tỉnh
function provinceByWard(admin: Admin, t: Prepared) {
  const found = new Set<Province>();
  for (const p of admin.provinces) if (p.wards.some((w) => t.joined.includes(` ${w.norm} `))) found.add(p);
  return found.size === 1 ? [...found][0] : undefined;
}

// Không thấy tên tỉnh: thành phố thuộc tỉnh đứng đầu một đoạn hoặc ngay sau số phường ("Phường 2, Đà Lạt") → tỉnh của nó (địa chỉ cũ).
// Chỉ là đoán (guess): ô địa chỉ không dùng khi đang gõ. Bỏ Điện Biên Phủ vì hầu hết là tên đường
function provinceByCity(admin: Admin, t: Prepared) {
  const found = new Set<Province>();
  for (const p of admin.provinces)
    for (const d of p.districts) {
      if (!d.norm.startsWith("thanh pho ") || d.core === "dien bien phu") continue;
      const at = d.core.includes(" ") ? t.joined.lastIndexOf(` ${d.core} `) : -1;
      if (t.joined.includes(` ${d.norm} `) || (at > 0 && /(?:,|phuong \d+)$/.test(t.joined.slice(0, at)))) found.add(p);
    }
  return found.size === 1 ? [...found][0] : undefined;
}

export type Detected = { kind: AddressKind; province?: Province; district?: District; ward?: Ward; districtScore: number; guess?: boolean };

export function detectIn(admin: Admin, text: string): Detected {
  const t = prepare(text);
  const ph = best(admin.provinces, t, { loose: true, aliases: provinceAliases });
  const sure = ph?.unit ?? provinceByWard(admin, t);
  const province = sure ?? provinceByCity(admin, t);
  if (!province) return { kind: admin.kind, districtScore: 0 };
  const exclude = span(ph);
  if (admin.kind === "new") return { kind: "new", province, ward: best(province.wards, t, { loose: true, exclude })?.unit, districtScore: 0 };
  const dh = best(province.districts, t, { loose: true, exclude });
  const wards = dh ? dh.unit.wards : province.wards;
  const wh = best(wards, t, { loose: !!dh, exclude });
  const district = dh?.unit ?? province.districts.find((d) => d.code === wh?.unit.district);
  return { kind: "old", province, district, ward: wh?.unit, districtScore: dh?.score ?? 0, guess: !sure };
}

// Tự chọn bộ địa chỉ: có quận / huyện ghi rõ, hoặc chỉ bộ cũ nhận ra tỉnh (tỉnh đã sáp nhập: Bình Dương, Quảng Nam…) → địa chỉ cũ
export function detect(admins: Partial<Record<AddressKind, Admin>>, text: string, force?: AddressKind): Detected | undefined {
  if (force) return admins[force] && detectIn(admins[force], text);
  const n = admins.new && detectIn(admins.new, text);
  const o = admins.old && detectIn(admins.old, text);
  if (o?.district && o.districtScore >= SEGMENT && (!n?.ward || o.ward)) return o;
  if (o?.province && !n?.province) return o;
  return n ?? o;
}

// Nhận ra phường mới nhưng tên đó cũng là quận / huyện cũ và chữ không ghi rõ "Phường" ("88 Láng Hạ, Đống Đa, Hà Nội") → khách có thể đang ghi quận
export const oldDistrict = (admins: Partial<Record<AddressKind, Admin>>, d: Detected, text: string) =>
  d.kind === "new" && !!d.ward && !!admins.old && !prepare(text).joined.includes(` ${d.ward.norm} `) && detectIn(admins.old, text).district?.core === d.ward.core;

export const areaOf = (d: Detected): Partial<AddressArea> => ({ kind: d.kind, province: d.province?.code, district: d.district?.code, ward: d.ward?.code });

const has = (t: Prepared, u: Unit, aliases: string[] = []) =>
  t.joined.includes(` ${u.norm} `) || [u.core, ...aliases].some((n) => n.length >= 2 && !/^\d+$/.test(n) && t.segments.some((s) => s === n || s.replace(/ /g, "") === n.replace(/ /g, "")));

// Chuỗi địa chỉ lưu vào đơn: chữ khách nhập + phường, (quận), tỉnh còn thiếu — đã có trong chữ thì không thêm lần nữa
export function compose(admin: Admin | undefined, text: string, area: Partial<AddressArea>) {
  const base = text.trim().replace(/[\s,]+$/, "");
  if (!admin) return base;
  const t = prepare(base);
  const { province, district, ward } = unitsOf(admin, area);
  const missing = [ward, district, province].filter((u): u is Unit => !!u && !has(t, u, u === province ? province.aliases : []));
  return [base, ...missing.map((u) => u.name)].filter(Boolean).join(", ");
}

// Loại đơn vị viết đứng trước tên (bỏ cùng tên): "P." / "Phường", "TP" / "Thành phố", "Q." …
const PREFIX = new Set(["phuong", "p", "f", "ph", "quan", "q", "huyen", "h", "xa", "x", "tinh", "tp", "tx", "tt", "thanh pho", "thi xa", "thi tran", "dac khu"]);
const numeric = (s: string) => /^\d+$/.test(s);

type Token = { start: number; end: number; seg: number; gone: boolean };

// Các từ của chữ gốc kèm vị trí; gone = thuộc tên phường / quận / tỉnh đã chọn
function unitTokens(admin: Admin, text: string, area: Partial<AddressArea>): Token[] {
  const { province, district, ward } = unitsOf(admin, area);
  const units = [ward, district, province].filter((u): u is Unit => !!u);
  if (!units.length) return [];
  let seg = 0;
  let prev = 0;
  const tokens = [...text.matchAll(/[^\s,;|]+/g)].map((m) => {
    if (/[,;|\n]/.test(text.slice(prev, m.index))) seg++;
    prev = m.index + m[0].length;
    return { start: m.index, end: prev, seg, gone: false };
  });
  const list: { w: string; tok: number }[] = [];
  tokens.forEach((t, i) =>
    words(expand(text.slice(t.start, t.end)))
      .split(" ")
      .filter(Boolean)
      .forEach((w) => list.push({ w, tok: i })),
  );
  const used = new Set<number>();
  const find = (seq: string[]) => {
    for (let i = list.length - seq.length; i >= 0; i--) if (seq.every((w, k) => !used.has(i + k) && list[i + k].w === w)) return i;
    return -1;
  };
  for (const u of units) {
    const names = [u.norm, ...(numeric(u.core) ? [] : [u.core]), ...(u === province ? province.aliases : [])].filter((n) => n.length >= 2);
    for (const name of names) {
      const at = find(name.split(" "));
      if (at < 0) continue;
      let from = at;
      while (from > 0 && !used.has(from - 1)) {
        const one = list[from - 1].w;
        if (from > 1 && !used.has(from - 2) && PREFIX.has(`${list[from - 2].w} ${one}`)) from -= 2;
        else if (PREFIX.has(one)) from -= 1;
        else break;
      }
      const to = at + name.split(" ").length;
      const before = list[from - 1];
      if (from === at && name !== u.norm && before && !used.has(from - 1) && /\d|^(?:duong|pho|cho|cau|hem|ngo)$/.test(before.w) && tokens[before.tok].seg === tokens[list[at].tok].seg) continue;
      const toks = new Set(list.slice(from, to).map((x) => x.tok));
      // Chỉ bỏ cả token (không cắt đôi "Q3", "TP.HCM")
      if (list.some((x, k) => toks.has(x.tok) && (k < from || k >= to))) continue;
      for (let k = from; k < to; k++) used.add(k);
      toks.forEach((t) => (tokens[t].gone = true));
      break;
    }
  }
  return tokens;
}

// Tin nhắn có địa chỉ: cắt ngay sau tên phường / quận / tỉnh cuối cùng ("…, Đà Lạt nha shop" → "…, Đà Lạt" + "nha shop"); không nhận ra → undefined.
// Viết ngược ("TP.HCM, Quận 1, 12 Lê Lợi") thì giữ cả câu
export function cutAfterUnits(admins: Partial<Record<AddressKind, Admin>>, text: string) {
  const d = detect(admins, text);
  const admin = d?.province && admins[d.kind];
  const gone = admin ? unitTokens(admin, text, areaOf(d)).filter((t) => t.gone) : [];
  if (!gone.length) return undefined;
  const end = gone[gone.length - 1].end;
  if (!/[\p{L}\d]/u.test(text.slice(0, gone[0].start)) && /^[\s,]*\d/.test(text.slice(end))) return { address: text, rest: "" };
  return { address: text.slice(0, end), rest: text.slice(end) };
}

// Bỏ tên phường / quận / tỉnh đã chọn khỏi chữ (có hay không có dấu phẩy: "45 Tân Lập Đông Hòa Hồ Chí Minh" → "45 Tân Lập"), giữ số nhà, tên đường.
// Tên đứng ngay sau số nhà trong cùng một đoạn ("45 Tân Lập", không có "Phường") là tên đường → giữ
export function stripUnits(admin: Admin | undefined, text: string, area: Partial<AddressArea>) {
  const tokens = admin ? unitTokens(admin, text, area) : [];
  if (!tokens.some((t) => t.gone)) return text;
  let out = "";
  let last = 0;
  for (const t of tokens)
    if (t.gone) {
      out += text.slice(last, t.start);
      last = t.end;
    }
  out += text.slice(last);
  return out
    .split(/\s*[,;\n|]\s*/)
    .map((p) => p.replace(/\s+/g, " ").replace(/^[\s\-–]+|[\s\-–]+$/g, ""))
    .filter(Boolean)
    .join(", ");
}

// Lựa chọn hiện có đã chứa mọi thứ chữ nhận ra (cùng bộ, cùng tỉnh, quận / phường nếu có) → giữ lựa chọn
export const covers = (sel: Partial<AddressArea> | undefined, a: Partial<AddressArea>) =>
  !!sel && sel.kind === a.kind && sel.province === a.province && (!a.district || a.district === sel.district) && (!a.ward || a.ward === sel.ward);

// Địa chỉ dán vào (Dán & nhập tự động): nhận tỉnh / phường, ghép lại thành "số nhà, tên đường, Phường …, Tỉnh …" + mã
export function tidyAddress(admins: Partial<Record<AddressKind, Admin>>, text: string): { address: string; area?: AddressArea } {
  const d = detect(admins, text);
  if (!d?.province) return { address: text.trim() };
  const area = areaOf(d);
  const admin = admins[d.kind];
  return { address: compose(admin, stripUnits(admin, text, area), area), area: isComplete(area) ? area : undefined };
}
