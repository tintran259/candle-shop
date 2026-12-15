// Danh mục đơn vị hành chính Việt Nam (docs/pages/address.md), lấy từ provinces.open-api.vn, đóng gói sẵn trong BO (data/*.json, chỉ tải khi mở ô địa chỉ):
// new = 34 tỉnh / thành, 2 cấp Tỉnh › Phường / Xã / Đặc khu (từ 1/7/2025); old = 63 tỉnh / thành, 3 cấp Tỉnh › Quận / Huyện › Phường / Xã / Thị trấn
import { words } from "@/lib/address/text";

export type AddressKind = "new" | "old";
// Mã hành chính lưu kèm chuỗi địa chỉ (Order.shippingArea, Cài đặt › Người gửi). district chỉ có ở địa chỉ cũ
export type AddressArea = { kind: AddressKind; province: number; district?: number; ward: number };

// norm: tên không dấu, chữ thường ("phuong ben thanh"); core: bỏ loại đơn vị ("ben thanh"); flat: core bỏ dấu cách ("benthanh")
export type Unit = { code: number; name: string; norm: string; core: string; flat: string };
export type Ward = Unit & { district?: number };
export type District = Unit & { wards: Ward[] };
export type Province = Unit & { wards: Ward[]; districts: District[]; aliases: string[] };
export type Admin = { kind: AddressKind; provinces: Province[] };

export const KIND_LABEL: Record<AddressKind, string> = { new: "Địa chỉ mới", old: "Địa chỉ cũ" };
export const KIND_HINT: Record<AddressKind, string> = { new: "34 tỉnh, từ 1/7/2025", old: "63 tỉnh, có quận / huyện" };

const TYPES = ["thanh pho", "thi tran", "dac khu", "thi xa", "phuong", "huyen", "quan", "tinh", "xa"];

// Cách viết tắt / tên quen gọi của tỉnh (so cả đoạn giữa hai dấu phẩy)
const ALIASES: Record<string, string[]> = {
  "ho chi minh": ["hcm", "tphcm", "sai gon", "saigon"],
  "ha noi": ["hn"],
  "ba ria vung tau": ["brvt", "vung tau"],
  "thua thien hue": ["hue"],
  "da nang": ["dn"],
  "hai phong": ["hp"],
  "can tho": ["ct"],
};

export function unit(code: number, name: string): Unit {
  const norm = words(name);
  const type = TYPES.find((t) => norm.startsWith(`${t} `));
  const core = type ? norm.slice(type.length + 1) : norm;
  return { code, name, norm, core, flat: core.replace(/ /g, "") };
}

type Pair = [number, string];
type RawNew = [number, string, Pair[]][];
type RawOld = [number, string, [number, string, Pair[]][]][];

export function buildAdmin(kind: AddressKind, raw: string): Admin {
  if (kind === "new")
    return { kind, provinces: (JSON.parse(raw) as RawNew).map(([c, n, ws]) => ({ ...unit(c, n), wards: ws.map(([wc, wn]) => unit(wc, wn)), districts: [], aliases: [] })).map(withAliases) };
  const provinces = (JSON.parse(raw) as RawOld).map(([c, n, ds]) => {
    const districts = ds.map(([dc, dn, ws]) => ({ ...unit(dc, dn), wards: ws.map(([wc, wn]) => ({ ...unit(wc, wn), district: dc })) }));
    return withAliases({ ...unit(c, n), districts, wards: districts.flatMap((d) => d.wards), aliases: [] });
  });
  return { kind, provinces };
}

const withAliases = (p: Province): Province => ({ ...p, aliases: ALIASES[p.core] ?? [] });

const cache = new Map<AddressKind, Promise<Admin>>();

// Tải một lần mỗi phiên (chunk riêng, ~90 KB / ~300 KB chưa nén)
export function loadAdmin(kind: AddressKind) {
  let p = cache.get(kind);
  if (!p) {
    p = (kind === "new" ? import("./data/new.json?raw") : import("./data/old.json?raw")).then((m) => buildAdmin(kind, m.default));
    p.catch(() => cache.delete(kind));
    cache.set(kind, p);
  }
  return p;
}

// Đơn vị theo mã (ward, district?, province) — dùng để ghép chuỗi địa chỉ
export function unitsOf(admin: Admin, a: Partial<AddressArea>) {
  const province = admin.provinces.find((p) => p.code === a.province);
  const district = province?.districts.find((d) => d.code === a.district);
  const ward = (district ?? province)?.wards.find((w) => w.code === a.ward);
  return { province, district, ward };
}

// Đủ mã để lưu: tỉnh + phường (+ quận / huyện với địa chỉ cũ)
export const isComplete = (a: Partial<AddressArea>): a is AddressArea => !!a.kind && !!a.province && !!a.ward && (a.kind === "new" || !!a.district);
