// "Dán & nhập tự động" (docs/pages/address.md#dán--nhập-tự-động): tách tên, SĐT, email, kênh đặt, địa chỉ từ tin nhắn khách
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { buildAdmin, type AddressKind } from "@/lib/address/admin";
import { formatPhone, parseCustomer } from "@/lib/orders/paste";

const load = (kind: AddressKind) => buildAdmin(kind, readFileSync(new URL(`../../src/lib/address/data/${kind}.json`, import.meta.url), "utf-8"));
const admins = { new: load("new"), old: load("old") };
const parse = (s: string) => parseCustomer(s, admins);

test("Nhiều dòng, không nhãn", () => {
  expect(parse("Ngô Thanh Vy\n0944889900\n12 Lê Lợi, P. Bến Thành, TP.HCM")).toEqual({
    name: "Ngô Thanh Vy",
    phone: "0944 889 900",
    address: "12 Lê Lợi, P. Bến Thành, TP.HCM",
  });
});

test("Có nhãn (Tên / SĐT / Đ/c / Email / Đặt qua), nhãn viết thường không dấu", () => {
  expect(parse("Họ tên: Trần Minh Anh\nSĐT: 0912.345.678\nĐ/c: 45 Lê Văn Sỹ, P12, Q3, HCM\nemail: anh@gmail.com\nĐặt qua: Facebook")).toEqual({
    name: "Trần Minh Anh",
    phone: "0912 345 678",
    address: "45 Lê Văn Sỹ, P12, Q3, HCM",
    email: "anh@gmail.com",
    channel: "facebook",
  });
  expect(parse("ten: Lan\nsdt: +84 988 777 666\ndia chi: 9 Pasteur, Bến Thành, HCM")).toMatchObject({ name: "Lan", phone: "0988 777 666", address: "9 Pasteur, Bến Thành, HCM" });
});

test("Một dòng: tên - SĐT - địa chỉ, hoặc liền nhau không dấu ngăn", () => {
  expect(parse("Ngô Thanh Vy - 0944 889 900 - 12 Lê Lợi, Phường Bến Thành, TP HCM")).toEqual({
    name: "Ngô Thanh Vy",
    phone: "0944 889 900",
    address: "12 Lê Lợi, Phường Bến Thành, TP HCM",
  });
  expect(parse("Ngô Thanh Vy 0944889900 12 Lê Lợi P Bến Thành Q1 HCM")).toEqual({ name: "Ngô Thanh Vy", phone: "0944 889 900", address: "12 Lê Lợi P Bến Thành Q1 HCM" });
  // Tên dính địa chỉ, SĐT ở cuối
  expect(parse("Lê Hoàng Nam 25 Hàng Bạc, Hoàn Kiếm, Hà Nội 0901234567")).toEqual({ name: "Lê Hoàng Nam", phone: "0901 234 567", address: "25 Hàng Bạc, Hoàn Kiếm, Hà Nội" });
});

test("Kênh đặt từ chữ trong tin; địa chỉ không có số nhà vẫn nhận nhờ tên tỉnh", () => {
  expect(parse("Khách zalo\nPhạm Thu\n0977 111 222\nẤp 2, xã Tân Thông Hội, Củ Chi, TP.HCM")).toEqual({
    name: "Phạm Thu",
    phone: "0977 111 222",
    address: "Ấp 2, xã Tân Thông Hội, Củ Chi, TP.HCM",
    channel: "zalo",
  });
  expect(parse("Chị Hồng\n0933 222 111\nPhường Hiệp Bình, Hồ Chí Minh")).toMatchObject({ name: "Chị Hồng", address: "Phường Hiệp Bình, Hồ Chí Minh" });
  // Họ trùng chữ địa chỉ (Ngô, Tô, Kiệt) không bị coi là địa chỉ
  expect(parse("Tô Tuấn Kiệt\n0909 000 111")).toEqual({ name: "Tô Tuấn Kiệt", phone: "0909 000 111" });
});

test("Không có gì nhận ra thì trả rỗng; định dạng SĐT", () => {
  expect(parse("")).toEqual({});
  expect(formatPhone("+84944889900")).toBe("0944 889 900");
  expect(formatPhone("0944-889-900")).toBe("0944 889 900");
});

test("Tin có lời chào, dòng đặt hàng: không nhầm thành tên / địa chỉ", () => {
  expect(parse("Chị ơi em đặt 2 cây vanilla nhé\nNgô Thanh Vy\n0944889900\n12 Lê Lợi, P. Bến Thành, TP.HCM")).toEqual({
    name: "Ngô Thanh Vy",
    phone: "0944 889 900",
    address: "12 Lê Lợi, P. Bến Thành, TP.HCM",
  });
  expect(parse("Shop ơi\nCho em hỏi\n2 hũ Moon Morning\nChị Hồng\n0933 222 111\n9 Pasteur, Bến Thành, HCM\nEm cảm ơn shop ạ")).toMatchObject({
    name: "Chị Hồng",
    address: "9 Pasteur, Bến Thành, HCM",
  });
  expect(parse("Em đặt 1 nến giao về 12 Lê Lợi, P. Bến Thành, TP.HCM nhé\nTrần Tiến Đạt 0944889900")).toMatchObject({ name: "Trần Tiến Đạt", address: "12 Lê Lợi, P. Bến Thành, TP.HCM" });
});
