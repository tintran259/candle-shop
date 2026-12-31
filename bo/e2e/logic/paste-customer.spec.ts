// "Dán & nhập tự động" (docs/pages/address.md#dán--nhập-tự-động): tách tên, SĐT, email, kênh đặt, địa chỉ từ tin nhắn khách
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { buildAdmin, type AddressKind } from "@/lib/address/admin";
import { tidyAddress } from "@/lib/address/detect";
import { formatPhone, parseCustomer } from "@/lib/orders/paste";

const load = (kind: AddressKind) => buildAdmin(kind, readFileSync(new URL(`../../src/lib/address/data/${kind}.json`, import.meta.url), "utf-8"));
const admins = { new: load("new"), old: load("old") };
const read = (s: string) => parseCustomer(s, admins);
// Không so ghi chú ở các test cũ: phần dư có test riêng bên dưới
const parse = (s: string) => {
  const { note: _note, ...values } = read(s).values;
  return values;
};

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

test("Một dòng có nhãn: tách theo nhãn và SĐT, không lấy nhãn làm tên", () => {
  const want = { name: "Lan Anh", phone: "0900 000 103", address: "25 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP.HCM" };
  expect(parse("Chị ơi cho em đặt 2 cây vanilla, tên Lan Anh, sđt 0900000103, địa chỉ 25 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP.HCM")).toEqual(want);
  expect(parse("Tên: Lan Anh - 0900000103 - 25 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP.HCM")).toEqual(want);
  expect(parse("Tên: Lan Anh, SĐT: 0900000103, Đ/c: 25 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP.HCM")).toEqual(want);
  expect(parse("Tên em là Lan Anh, số điện thoại 0900000103 - địa chỉ giao 25 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP.HCM")).toEqual(want);
  expect(parse("Tên: Lan Anh - số điện thoại 0900000103 - 25 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP.HCM")).toEqual(want);
  // Đường Tên Lửa không phải nhãn Tên
  expect(parse("Lan Anh\n0900000103\n450 Tên Lửa, Bình Trị Đông B, Bình Tân, TP.HCM")).toMatchObject({ name: "Lan Anh", address: "450 Tên Lửa, Bình Trị Đông B, Bình Tân, TP.HCM" });
});

// Tin thật thường gặp: cụm mở đầu, lời đệm cuối câu, lời dặn — [tin, kết quả]
const REAL: [string, object][] = [
  [
    "ship cho Nguyễn Thị Mai 0900.000.027 số 5 hẻm 12 đường Phan Đình Phùng, Phường 2, Đà Lạt nha shop",
    { name: "Nguyễn Thị Mai", phone: "0900 000 027", address: "số 5 hẻm 12 đường Phan Đình Phùng, Phường 2, Đà Lạt" },
  ],
  ["em ơi gửi cho chị Hồng Nhung, 12 Lê Lợi, Phường Bến Thành, TP.HCM giúp chị với, sđt 0900 000 028", { name: "Hồng Nhung", phone: "0900 000 028", address: "12 Lê Lợi, Phường Bến Thành, TP.HCM" }],
  [
    "Tên: Lê Văn Bình\nSĐT: +84 900 000 030\nĐ/c: 45 Trần Phú, Phường Hải Châu, Đà Nẵng nhé shop\nGọi trước khi giao",
    { name: "Lê Văn Bình", phone: "0900 000 030", address: "45 Trần Phú, Phường Hải Châu, Đà Nẵng", note: "Gọi trước khi giao" },
  ],
  [
    "Phạm Quốc Anh, 0900000035, 88 Láng Hạ, Đống Đa, Hà Nội, giao sau 6h tối nha em",
    { name: "Phạm Quốc Anh", phone: "0900 000 035", address: "88 Láng Hạ, Đống Đa, Hà Nội", note: "giao sau 6h tối nha em" },
  ],
  [
    "Trần Minh\n0900 000 033\n12/5 đường số 8, Linh Trung, Thủ Đức, HCM\nchị lấy 2 cây lavender, gói quà giúp chị",
    { name: "Trần Minh", phone: "0900 000 033", address: "12/5 đường số 8, Linh Trung, Thủ Đức, HCM", note: "chị lấy 2 cây lavender, gói quà giúp chị" },
  ],
  ["0900000034 Vy 12 Lê Lợi Bến Thành Hồ Chí Minh nha", { name: "Vy", phone: "0900 000 034", address: "12 Lê Lợi Bến Thành Hồ Chí Minh" }],
  [
    "cho mình 2 hộp nến nha, ship về 102 Nguyễn Văn Cừ, phường An Khánh, Cần Thơ, mình tên Khánh Linh sđt 0900000036",
    { name: "Khánh Linh", phone: "0900 000 036", address: "102 Nguyễn Văn Cừ, phường An Khánh, Cần Thơ", note: "cho mình 2 hộp nến nha" },
  ],
  [
    "Sdt 0900000041 Ngọc Ánh\nđịa chỉ 7 Bạch Đằng, Phường 2, Tân Bình, TP.HCM (gần sân bay)",
    { name: "Ngọc Ánh", phone: "0900 000 041", address: "7 Bạch Đằng, Phường 2, Tân Bình, TP.HCM", note: "(gần sân bay)" },
  ],
  [
    "Bảo Châu 0900000042 facebook.com/baochau.99 23 Quang Trung, Phường Hà Đông, Hà Nội",
    { name: "Bảo Châu", phone: "0900 000 042", channel: "facebook", address: "23 Quang Trung, Phường Hà Đông, Hà Nội", note: "facebook.com/baochau.99" },
  ],
];
for (const [text, want] of REAL) test(`Tin thật: ${text.slice(0, 45).replace(/\n/g, " / ")}…`, () => expect(read(text).values).toEqual(want));

test("Tên trùng lời đệm khi bỏ dấu, địa chỉ viết ngược, giao tới sau dòng đặt hàng", () => {
  expect(read("TP.HCM, Quận 1, Phường Bến Nghé, 12 Lê Lợi\nMinh 0900000051").values).toEqual({ name: "Minh", phone: "0900 000 051", address: "TP.HCM, Quận 1, Phường Bến Nghé, 12 Lê Lợi" });
  expect(read("Ship giúp em 1 set nến tới 5 Lý Tự Trọng, Nha Trang, Khánh Hòa. Em tên Phương Thảo, 0900000055. Che tên sản phẩm giúp em").values).toMatchObject({
    name: "Phương Thảo",
    address: "5 Lý Tự Trọng, Nha Trang, Khánh Hòa",
  });
});

// Báo cáo 25/12/2026 (K21): so bỏ dấu nên "Phương" thành phường, "Quân" thành quận
const HOME = "12 Lê Lợi, Phường Bến Thành, TP.HCM";
for (const name of [
  "Trần Thu Phương",
  "Nguyễn Minh Quân",
  "Phương Anh",
  "Lê Hoàng Em",
  "Trần Văn Hợp",
  "Bùi Xuân Trường",
  "Lê Long An",
  "Lê Hà My",
  "Lê Thị Nến",
  "Nguyễn Tiến Đạt",
  "Dương Thị Xá",
  "Tran Thu Phuong",
  "Phuong Anh",
  "Nguyen Minh Quan",
])
  test(`Tên trùng từ địa chỉ / lời đệm: ${name}`, () => {
    const want = { name, phone: "0900 000 130", address: HOME };
    expect(read(`${name}\n0900000130\n${HOME}`).values).toEqual(want);
    expect(read(`${name} - 0900000130 - ${HOME}`).values).toEqual(want);
    expect(read(`${name} 0900000130 ${HOME}`).values).toEqual(want);
    expect(read(`${name}, ${HOME}, 0900000130`).values).toEqual(want);
    expect(read(`${name}/0900000130/${HOME}`).values).toEqual(want);
    expect(read(`ship cho ${name} số 0900000130, ${HOME} nha shop`).values).toEqual(want);
    expect(read(`gửi về ${HOME} cho ${name} sđt 0900000130`).values).toEqual(want);
    expect(read(`Địa chỉ: ${HOME}. Tên ${name}. Số 0900000130`).values).toEqual(want);
    expect(read(`Tên: ${name}\nSĐT: 0900000130\nĐ/c: ${HOME}`).values).toEqual(want);
    // Tên dính số nhà. Viết không dấu "Quan 12 …", "Phuong 12 …" không phân biệt được với Quận 12, Phường 12
    if (!/(?:Quan|Phuong)$/.test(name)) expect(read(`${name} ${HOME} 0900000130`).values).toEqual(want);
  });

test("Báo cáo K21: tên giữa câu, số có ngoặc, KTX, cụm dẫn địa chỉ, ngăn bằng dấu /", () => {
  const anh = { name: "Hồng Ánh", phone: "0900 000 131", address: HOME };
  expect(read(`Dạ em tên Hồng Ánh ạ... sdt em 0900000131, ${HOME}`).values).toEqual(anh);
  expect(read(`Dạ em tên Hồng Ánh ạ, nhà ở ${HOME}, số mình 0900000131`).values).toEqual(anh);
  expect(read(`Dạ em tên Hồng Ánh ạ. Nhà em ở ${HOME}. Số của em là 0900000131`).values).toEqual(anh);
  expect(read(`cho Quỳnh Như số 0900000131 ${HOME}`).values).toEqual({ ...anh, name: "Quỳnh Như" });
  for (const p of ["(+84) 900.000.132", "(+84)900000132", "+84 (0)900000132".replace("(0)", "0"), "84900000132"])
    expect(read(`Mai Uyên ${p} ${HOME}`).values).toEqual({ name: "Mai Uyên", phone: "0900 000 132", address: HOME });
  expect(read("Mai Uyên\n0900000133\nKTX khu B ĐHQG, Dĩ An, Bình Dương").values).toEqual({ name: "Mai Uyên", phone: "0900 000 133", address: "KTX khu B ĐHQG, Dĩ An, Bình Dương" });
  expect(read("Mai Uyên, 0900000133, Dĩ An, Bình Dương").values).toEqual({ name: "Mai Uyên", phone: "0900 000 133", address: "Dĩ An, Bình Dương" });
  expect(read("Mai Uyên/0900000133/31 Lê Duẩn").values).toEqual({ name: "Mai Uyên", phone: "0900 000 133", address: "31 Lê Duẩn" });
  expect(read("Mai Uyên/0900000133/12/5 Lê Duẩn/Phường Bến Thành/TP.HCM").values).toMatchObject({ name: "Mai Uyên", address: "12/5 Lê Duẩn, Phường Bến Thành, TP.HCM" });
});

test("Chữ tổ hợp (chép từ macOS / iPhone) đọc như chữ thường", () => {
  expect(read("Nguyễn Thị Mai\n0900000039\n12 Lê Lợi, Phường Bến Thành, TP.HCM".normalize("NFD")).values).toEqual({
    name: "Nguyễn Thị Mai",
    phone: "0900 000 039",
    address: "12 Lê Lợi, Phường Bến Thành, TP.HCM",
  });
});

test("Chưa chắc thì đánh dấu cần kiểm tra: Anh Thư, thiếu phường, hai số điện thoại", () => {
  const thu = read("Giao cho Anh Thư 0900000029 chung cư Sunrise City, 25 Nguyễn Hữu Thọ, Quận 7, TP.HCM ạ, giao giờ hành chính");
  expect(thu.values).toEqual({ name: "Anh Thư", phone: "0900 000 029", address: "chung cư Sunrise City, 25 Nguyễn Hữu Thọ, Quận 7, TP.HCM", note: "giao giờ hành chính" });
  expect(thu.check).toEqual({ name: "Có thể là xưng hô", address: "Chưa thấy phường / xã" });

  expect(read("Lan 0900000035, 88 Láng Hạ, Đống Đa, Hà Nội").check.address).toContain("trùng tên quận / huyện cũ");

  const two = read("Người đặt: Lan 0900000031\nNgười nhận: Hoa 0900000032\n9 Pasteur, Phường Sài Gòn, TP.HCM");
  expect(two.values).toEqual({ name: "Hoa", phone: "0900 000 032", address: "9 Pasteur, Phường Sài Gòn, TP.HCM", note: "Người đặt: Lan 0900000031" });
  expect([...two.phones].sort()).toEqual(["0900 000 031", "0900 000 032"]);
  expect(two.check.phone).toBeTruthy();
});

test("Phường 2, Đà Lạt: không ghi tỉnh vẫn nhận ra Lâm Đồng nhờ tên thành phố", () => {
  expect(tidyAddress(admins, "5 Phan Đình Phùng, Phường 2, Đà Lạt").address).toBe("5 Phan Đình Phùng, Phường 2, Thành phố Đà Lạt, Tỉnh Lâm Đồng");
});

test("Tin rất dài (dán nhầm cả đoạn chat) vẫn đọc nhanh", () => {
  const long = "chị ơi cho em hỏi giá nến, 12 Lê Lợi Phường Bến Thành\n".repeat(400);
  read(long);
  const t0 = performance.now();
  read(long);
  expect(performance.now() - t0).toBeLessThan(300);
});

test("Mã thiệp lời chúc: tin Zalo mẫu của web, link thiệp, dạng có gạch; không lẫn vào địa chỉ / ghi chú", () => {
  const zalo = read("Shop ơi, mình muốn đặt nến kèm thiệp lời chúc. Mã thiệp: K7QM-2X9P\nNgô Thanh Vy 0944889900\n12 Lê Lợi, P. Bến Thành, TP.HCM");
  expect(zalo.values.greetingCode).toBe("K7QM-2X9P");
  expect(zalo.values.name).toBe("Ngô Thanh Vy");
  expect(zalo.values.address).toBe("12 Lê Lợi, P. Bến Thành, TP.HCM");
  expect(zalo.values.note ?? "").not.toContain("K7QM");
  expect(read("mã thiệp k7qm 2x9p, giao giúp em nhé").values.greetingCode).toBe("K7QM-2X9P");
  expect(read("Thiệp: https://2510candle.vn/thiep/Q3HV8TRN\nLan 0912345678").values.greetingCode).toBe("Q3HV-8TRN");
  expect(read("Lan 0912345678, thiệp q3hv-8trn").values.greetingCode).toBe("Q3HV-8TRN");
  // Không phải mã thiệp: SĐT có gạch, ngày, mã đơn, chữ thường có gạch không có số
  for (const s of ["0944-889-900", "2026-12-31", "SC261231001", "nhà-xinh dễ-thương", "ABCD-EFGH"]) expect(read(`Lan ${s}`).values.greetingCode).toBeUndefined();
});
