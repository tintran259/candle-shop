// Cài đặt › Giao diện web › Logo: cảnh báo logo khó thấy trên nền của nó / không có nền trong suốt (lib/site-theme/logo-contrast.ts) — chế độ lưu trên trình duyệt
import { expect, test } from "./support/harness.mjs";

// Logo giả 400×100 vẽ trên trình duyệt: khối chữ màu `ink`, nền trong suốt (bg null) hoặc nền đặc
const logoPng = async (page, ink: string, bg: string | null = null) => {
  const b64 = await page.evaluate(
    ([ink, bg]) => {
      const canvas = Object.assign(document.createElement("canvas"), { width: 400, height: 100 });
      const ctx = canvas.getContext("2d");
      if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 400, 100);
      }
      ctx.fillStyle = ink;
      ctx.fillRect(40, 30, 320, 40);
      return canvas.toDataURL("image/png").split(",")[1];
    },
    [ink, bg],
  );
  return { name: "logo.png", mimeType: "image/png", buffer: Buffer.from(b64, "base64") };
};

test("Logo màu kem ở ô Logo tối: cảnh báo khó thấy trên nền kem, ô Logo sáng thì không; đổi logo tối màu / bỏ ảnh thì hết; ảnh nền đặc báo riêng", async ({ page, t }) => {
  void t;
  await page.goto("/settings/site-theme/default");
  const logo = page.getByRole("region", { name: "Logo", exact: true });
  const files = logo.locator("input[type=file]");
  const cream = await logoPng(page, "#efe9dc");
  const darkWarning = logo.getByText(/Logo này sáng màu, trên nền kem gần như không thấy/);
  const lightWarning = logo.getByText(/Logo này tối màu, trên ảnh hero tối sẽ khó thấy/);
  const solidWarning = logo.getByText(/Ảnh không có nền trong suốt/);

  // Ô thứ hai = Logo tối (nền kem): logo màu kem → cảnh báo, gợi ý bỏ ảnh để dùng logo có sẵn
  await files.nth(1).setInputFiles(cream);
  await expect(darkWarning).toBeVisible();
  await expect(darkWarning).toContainText("Hoặc bấm Bỏ ảnh để dùng logo có sẵn của web.");
  // Cùng logo ở ô Logo sáng (trên ảnh hero tối): rõ, không cảnh báo
  await files.nth(0).setInputFiles(cream);
  await expect(logo.getByRole("button", { name: "Bỏ ảnh: Logo sáng" })).toBeVisible();

  // Đổi logo màu mực cho ô Logo tối → hết cảnh báo
  await files.nth(1).setInputFiles(await logoPng(page, "#312d28"));
  await expect(darkWarning).toHaveCount(0);
  await expect(lightWarning).toHaveCount(0);

  // Ảnh nền đặc (không trong suốt): báo riêng; bỏ ảnh thì hết
  await files.nth(1).setInputFiles(await logoPng(page, "#312d28", "#ffffff"));
  await expect(solidWarning).toBeVisible();
  await logo.getByRole("button", { name: "Bỏ ảnh: Logo tối" }).click();
  await expect(solidWarning).toHaveCount(0);
});
