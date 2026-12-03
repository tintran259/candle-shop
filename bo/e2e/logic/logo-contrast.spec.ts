// Cảnh báo logo khó thấy trên nền (BO › Giao diện web › Logo): trung vị độ tương phản các điểm ảnh đặc so với màu nền (lib/site-theme/logo-contrast.ts)
import { expect, test } from "@playwright/test";
import { logoContrast, logoIssue, MIN_CONTRAST } from "@/lib/site-theme/logo-contrast";

const CREAM = "#f5f2e9";
const NIGHT = "#282720";

// Ảnh giả: n điểm màu hex với độ trong suốt alpha
const px = (hex: string, n: number, alpha = 255) => Array.from({ length: n }, () => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), alpha]).flat();

test("Logo màu kem: khó thấy trên nền kem (ô Logo tối), rõ trên nền tối (ô Logo sáng)", () => {
  const logo = [...px("#efe9dc", 40), ...px("#000000", 60, 0)];
  expect(logoIssue(logo, CREAM)).toBe("contrast");
  expect(logoIssue(logo, NIGHT)).toBeNull();
});

test("Logo nâu đồng có sẵn của web đủ rõ trên nền kem; logo màu mực đặt ở ô Logo sáng thì khó thấy trên nền tối", () => {
  const copper = [...px("#876042", 30), ...px("#ffffff", 70, 0)];
  expect(logoContrast(copper, CREAM).contrast).toBeGreaterThan(4.5);
  expect(logoIssue(copper, CREAM)).toBeNull();
  expect(logoIssue([...px("#312d28", 30), ...px("#ffffff", 70, 0)], NIGHT)).toBe("contrast");
});

test("Logo nhiều màu: tính theo màu chiếm phần lớn (chữ kem + mũ Noel đỏ → vẫn khó thấy trên nền kem)", () => {
  const logo = [...px("#f3ede0", 50), ...px("#b3262e", 20), ...px("#000000", 30, 0)];
  expect(logoContrast(logo, CREAM).contrast).toBeLessThan(MIN_CONTRAST);
});

test("Viền mờ (dưới 50% đặc) không tính; ảnh trong suốt hết thì không đánh giá", () => {
  const logo = [...px("#312d28", 20), ...px("#f5f2e9", 50, 100), ...px("#000000", 30, 0)];
  expect(logoIssue(logo, CREAM)).toBeNull();
  expect(logoContrast(px("#000000", 10, 0), CREAM)).toEqual({ contrast: null, solid: false });
  expect(logoIssue(px("#000000", 10, 0), CREAM)).toBeNull();
});

test("Ảnh không có chỗ nào trong suốt (JPG, PNG nền đặc): báo riêng", () => {
  expect(logoIssue([...px("#ffffff", 80), ...px("#312d28", 20)], CREAM)).toBe("solid");
});
