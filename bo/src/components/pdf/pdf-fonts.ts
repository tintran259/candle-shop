// Font cho các file PDF (bảng giá sỉ, thẻ sản phẩm): Be Vietnam Pro trong bo/public/fonts (OFL). Import để đăng ký một lần
import { Font } from "@react-pdf/renderer";

const origin = typeof window !== "undefined" ? window.location.origin : "";
Font.register({
  family: "Body",
  fonts: [
    { src: `${origin}/fonts/BeVietnamPro-Regular.ttf`, fontWeight: 400 },
    { src: `${origin}/fonts/BeVietnamPro-Medium.ttf`, fontWeight: 500 },
    { src: `${origin}/fonts/BeVietnamPro-SemiBold.ttf`, fontWeight: 600 },
  ],
});
// Không ngắt chữ tiếng Việt giữa từ
Font.registerHyphenationCallback((word) => [word]);
