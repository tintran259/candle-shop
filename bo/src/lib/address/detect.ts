// Tự nhận tỉnh / (quận, huyện) / phường từ ô địa chỉ khách nhập (docs/pages/address.md#tự-nhận-địa-chỉ), như ô địa chỉ của SPX:
// so tên đầy đủ ("phường bến thành"), tên không có loại đơn vị khi đứng riêng một đoạn ("…, Bến Thành, …"), tên nhiều chữ nằm giữa câu, tên viết tắt tỉnh.
// Ưu tiên khớp chắc hơn, rồi đoạn nằm sau (địa chỉ viết từ nhỏ tới lớn), rồi tên dài hơn. Địa chỉ có quận / huyện (hoặc tỉnh cũ đã sáp nhập) → địa chỉ cũ
import { unitsOf, type Admin, type AddressArea, type AddressKind, type District, type Province, type Unit, type Ward } from "@/lib/address/admin";
import { prepare, splitParts, words, type Prepared } from "@/lib/address/text";

type Hit<T> = { unit: T; score: number; pos: number; end: number };
type Span = [number, number];

const FULL = 3;
const SEGMENT = 2.5;
const LOOSE = 1.5;

function best<T extends Unit>(units: T[], t: Prepared, o: { loose: boolean; exclude?: Span; aliases?: (u: T) => string[] }): Hit<T> | undefined {
  let top: Hit<T> | undefined;
  const take = (h: Hit<T>) => {
    if (o.exclude && h.pos < o.exclude[1] && h.end > o.exclude[0] && h.score < FULL) return;
    if (!top || h.score > top.score || (h.score === top.score && (h.pos > top.pos || (h.pos === top.pos && h.unit.norm.length > top.unit.norm.length)))) top = h;
  };
  for (const u of units) {
    const full = t.joined.lastIndexOf(` ${u.norm} `);
    if (full >= 0) take({ unit: u, score: FULL, pos: full, end: full + u.norm.length + 1 });
    const names = [u.core, ...(o.aliases?.(u) ?? [])].filter((n) => n.length >= 2 && !/^\d+$/.test(n));
    for (const name of names) {
      const flat = name.replace(/ /g, "");
      for (let i = t.segments.length - 1; i >= 0; i--) {
        const s = t.segments[i];
        if (s === name || s.replace(/ /g, "") === flat) {
          take({ unit: u, score: SEGMENT, pos: t.starts[i], end: t.starts[i] + s.length });
          break;
        }
      }
      // Tên nhiều chữ nằm giữa câu ("123 Lê Lợi Bến Thành Hồ Chí Minh")
      if (o.loose && name.includes(" ") && name.length >= 5) {
        const at = t.joined.lastIndexOf(` ${name} `);
        if (at >= 0) take({ unit: u, score: LOOSE, pos: at, end: at + name.length + 1 });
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

export type Detected = { kind: AddressKind; province?: Province; district?: District; ward?: Ward; districtScore: number };

export function detectIn(admin: Admin, text: string): Detected {
  const t = prepare(text);
  const ph = best(admin.provinces, t, { loose: true, aliases: provinceAliases });
  const province = ph?.unit ?? provinceByWard(admin, t);
  if (!province) return { kind: admin.kind, districtScore: 0 };
  const exclude = span(ph);
  if (admin.kind === "new") return { kind: "new", province, ward: best(province.wards, t, { loose: true, exclude })?.unit, districtScore: 0 };
  const dh = best(province.districts, t, { loose: true, exclude });
  const wards = dh ? dh.unit.wards : province.wards;
  const wh = best(wards, t, { loose: !!dh, exclude });
  const district = dh?.unit ?? province.districts.find((d) => d.code === wh?.unit.district);
  return { kind: "old", province, district, ward: wh?.unit, districtScore: dh?.score ?? 0 };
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

// Bỏ các đoạn là tên phường / quận / tỉnh đã chọn trước đó (khi đổi lựa chọn), giữ phần số nhà, tên đường
export function stripUnits(admin: Admin | undefined, text: string, area: Partial<AddressArea>) {
  if (!admin) return text;
  const { province, district, ward } = unitsOf(admin, area);
  const units = [ward, district, province].filter((u): u is Unit => !!u);
  if (!units.length) return text;
  const keep = splitParts(text).filter((part) => {
    const t = prepare(part);
    return !units.some((u) => t.segments.length === 1 && (t.segments[0] === words(u.name) || has(t, u, u === province ? province.aliases : [])));
  });
  return keep.join(", ");
}
