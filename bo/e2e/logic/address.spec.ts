// Ô địa chỉ (docs/pages/address.md#tự-nhận-địa-chỉ): tự nhận tỉnh / quận / phường từ chữ khách nhập (mới / cũ, viết tắt, không dấu, không dấu phẩy),
// ghép chuỗi lưu đơn không lặp tên, bỏ tên phường / tỉnh cũ khi đổi lựa chọn
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { buildAdmin, unitsOf, type AddressKind } from "@/lib/address/admin";
import { areaOf, compose, covers, detect, stripUnits, tidyAddress, type Detected } from "@/lib/address/detect";

const load = (kind: AddressKind) => buildAdmin(kind, readFileSync(new URL(`../../src/lib/address/data/${kind}.json`, import.meta.url), "utf-8"));
const admins = { new: load("new"), old: load("old") };
const names = (d?: Detected) => [d?.kind, d?.province?.name, d?.district?.name, d?.ward?.name].filter(Boolean).join(" / ");

test("Dữ liệu: 34 tỉnh mới (3.321 phường / xã), 63 tỉnh cũ; Quảng Ninh, Bắc Ninh, Đồng Nai là Tỉnh", () => {
  expect(admins.new.provinces).toHaveLength(34);
  expect(admins.new.provinces.reduce((s, p) => s + p.wards.length, 0)).toBe(3321);
  expect(admins.old.provinces).toHaveLength(63);
  expect(admins.new.provinces.filter((p) => p.name.startsWith("Thành phố")).map((p) => p.core)).toEqual(["ha noi", "hai phong", "hue", "da nang", "ho chi minh", "can tho"]);
});

test("Tự nhận địa chỉ mới (2 cấp)", () => {
  const cases: [string, string][] = [
    ["12 Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh", "new / Thành phố Hồ Chí Minh / Phường Bến Thành"],
    ["12 le loi, p. ben thanh, tp.hcm", "new / Thành phố Hồ Chí Minh / Phường Bến Thành"],
    ["12 Lê Lợi, Bến Thành, HCM", "new / Thành phố Hồ Chí Minh / Phường Bến Thành"],
    ["25 Hàng Bạc Phường Hoàn Kiếm Hà Nội", "new / Thành phố Hà Nội / Phường Hoàn Kiếm"],
    ["Thôn 3, Đặc khu Phú Quốc, An Giang", "new / Tỉnh An Giang / Đặc khu Phú Quốc"],
    ["67/10 Đường 38, Phường Hiệp Bình, TP HCM", "new / Thành phố Hồ Chí Minh / Phường Hiệp Bình"],
    // Không ghi tỉnh: phường ghi đủ loại, chỉ có ở một tỉnh
    ["5 Nguyễn Huệ, Phường Sài Gòn", "new / Thành phố Hồ Chí Minh / Phường Sài Gòn"],
  ];
  for (const [text, want] of cases) expect(names(detect(admins, text)), text).toBe(want);
});

test("Tự nhận địa chỉ cũ (có quận / huyện, tỉnh đã sáp nhập)", () => {
  const cases: [string, string][] = [
    ["12 Lê Lợi, P.Bến Thành, Q.1, TP.HCM", "old / Thành phố Hồ Chí Minh / Quận 1 / Phường Bến Thành"],
    ["45 Lê Văn Sỹ, P12, Q3, HCM", "old / Thành phố Hồ Chí Minh / Quận 3 / Phường 12"],
    ["Số 8, Phường Phú Cường, Thành phố Thủ Dầu Một, Bình Dương", "old / Tỉnh Bình Dương / Thành phố Thủ Dầu Một / Phường Phú Cường"],
    ["ấp 2, xã Tân Thông Hội, huyện Củ Chi, tp hồ chí minh", "old / Thành phố Hồ Chí Minh / Huyện Củ Chi / Xã Tân Thông Hội"],
  ];
  for (const [text, want] of cases) expect(names(detect(admins, text)), text).toBe(want);
});

test("Chỉ nhận một phần hoặc không nhận khi chữ chưa đủ", () => {
  expect(names(detect(admins, "12 Lê Lợi"))).toBe("new");
  expect(names(detect(admins, "12 Lê Lợi, Đà Nẵng"))).toBe("new / Thành phố Đà Nẵng");
  // Bắt buộc bộ cũ (người dùng đã chọn Địa chỉ cũ)
  expect(names(detect(admins, "Phường Bến Thành, Quận 1, Hồ Chí Minh", "old"))).toBe("old / Thành phố Hồ Chí Minh / Quận 1 / Phường Bến Thành");
});

test("Ghép chuỗi lưu đơn: thêm tên còn thiếu, không lặp; đổi lựa chọn thì bỏ tên cũ", () => {
  const d = detect(admins, "12 Lê Lợi, P. Bến Thành, TP.HCM")!;
  const area = { kind: d.kind, province: d.province!.code, ward: d.ward!.code };
  // Chữ đã có đủ phường + tỉnh (viết tắt) → giữ nguyên
  expect(compose(admins.new, "12 Lê Lợi, P. Bến Thành, TP.HCM", area)).toBe("12 Lê Lợi, P. Bến Thành, TP.HCM");
  // Chỉ có số nhà → thêm tên đầy đủ
  expect(compose(admins.new, "12 Lê Lợi", area)).toBe("12 Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh");
  // Đổi phường: bỏ đoạn phường / tỉnh cũ rồi ghép tên mới
  const other = admins.new.provinces.find((p) => p.code === area.province)!.wards.find((w) => w.name === "Phường Sài Gòn")!;
  const street = stripUnits(admins.new, "12 Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh", area);
  expect(street).toBe("12 Lê Lợi");
  expect(compose(admins.new, street, { ...area, ward: other.code })).toBe("12 Lê Lợi, Phường Sài Gòn, Thành phố Hồ Chí Minh");
  expect(unitsOf(admins.new, area).ward?.name).toBe("Phường Bến Thành");
});

// Lỗi 16/12/2026: dán "45 Tân Lập Đông Hòa Hồ Chí Minh" (không dấu phẩy) → ô chữ vẫn giữ cả tên phường / tỉnh
test("Cắt tên phường / quận / tỉnh khỏi ô chữ, kể cả không có dấu phẩy; giữ tên đường trùng tên phường", () => {
  const cut = (text: string) => {
    const d = detect(admins, text)!;
    return stripUnits(admins[d.kind], text, areaOf(d));
  };
  const cases: [string, string][] = [
    ["45 Tân Lập Đông Hòa Hồ Chí Minh", "45 Tân Lập"],
    ["45 Tân Lập, Đông Hòa, Hồ Chí Minh", "45 Tân Lập"],
    ["45 Tân Lập Phường Đông Hòa TP.HCM", "45 Tân Lập"],
    ["45 tan lap dong hoa tphcm", "45 tan lap"],
    ["12 Lê Lợi, P. Bến Thành, TP.HCM", "12 Lê Lợi"],
    ["12 Lê Lợi Bến Thành Hồ Chí Minh", "12 Lê Lợi"],
    ["12 Lê Lợi - Bến Thành - HCM", "12 Lê Lợi"],
    ["45 Lê Văn Sỹ, P12, Q3, HCM", "45 Lê Văn Sỹ"],
    ["ấp 2, xã Tân Thông Hội, huyện Củ Chi, tp hồ chí minh", "ấp 2"],
    ["25 Hàng Bạc Phường Hoàn Kiếm Hà Nội", "25 Hàng Bạc"],
    // Chỉ có tỉnh: bỏ tỉnh, giữ phần còn lại
    ["12 Lê Lợi, Đà Nẵng", "12 Lê Lợi"],
  ];
  for (const [text, want] of cases) expect(cut(text), text).toBe(want);
  // Tên đường trùng tên phường, đứng ngay sau số nhà ("12 Bến Thành") → là tên đường, giữ
  const area = areaOf(detect(admins, "Phường Bến Thành, TP.HCM")!);
  expect(stripUnits(admins.new, "12 Bến Thành", area)).toBe("12 Bến Thành");
  expect(stripUnits(admins.new, "12 Bến Thành, Phường Bến Thành", area)).toBe("12 Bến Thành");
});

// Lỗi có từ trước: "88 Láng Hạ, Đống Đa" bị đoán thành Phường Láng Hạ
test("Tên đường ngay sau số nhà không bị nhận thành phường", () => {
  expect(detect(admins, "88 Láng Hạ, Đống Đa, Hà Nội")).not.toMatchObject({ ward: { name: "Phường Láng Hạ" } });
  expect(detect(admins, "12 Lê Lợi Bến Thành Hồ Chí Minh")?.ward?.name).toBe("Phường Bến Thành");
  expect(detect(admins, "chợ Bình Tây, TP.HCM")?.ward).toBeUndefined();
  expect(detect(admins, "12A Điện Biên Phủ")?.province).toBeUndefined();
});

test("Dán & nhập tự động: ghép địa chỉ gọn + mã; lựa chọn giữ nguyên khi chữ bớt tên", () => {
  const t = tidyAddress(admins, "45 Tân Lập Đông Hòa Hồ Chí Minh");
  expect(t.address).toBe("45 Tân Lập, Phường Đông Hòa, Thành phố Hồ Chí Minh");
  expect(t.area).toMatchObject({ kind: "new", province: 79 });
  expect(unitsOf(admins.new, t.area!).ward?.name).toBe("Phường Đông Hòa");
  // Chưa đủ phường → không có mã, chuỗi vẫn gọn
  expect(tidyAddress(admins, "12 Lê Lợi Đà Nẵng")).toEqual({ address: "12 Lê Lợi, Thành phố Đà Nẵng", area: undefined });
  expect(tidyAddress(admins, "12 Lê Lợi")).toEqual({ address: "12 Lê Lợi" });
  // Xóa "Hồ Chí Minh" khỏi chữ: chữ không còn nhận ra tỉnh → giữ lựa chọn (ô địa chỉ không đổi lựa chọn)
  expect(detect(admins, "45 Tân Lập Đông Hòa")?.province).toBeUndefined();
  // Chữ nhận ra ít hơn lựa chọn → giữ; nhận ra phường / tỉnh khác → đổi
  const sel = t.area!;
  expect(covers(sel, areaOf(detect(admins, "45 Tân Lập, TP.HCM")!))).toBe(true);
  expect(covers(sel, areaOf(detect(admins, "45 Tân Lập, Phường Bến Thành, TP.HCM")!))).toBe(false);
  expect(covers(sel, areaOf(detect(admins, "45 Tân Lập, Đà Nẵng")!))).toBe(false);
});
