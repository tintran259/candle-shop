// Thẻ QR in kèm hũ nến (docs/pages/greetings.md#in-thẻ-qr): A4 dọc, 9 thẻ 55 × 85 mm / trang, viền mảnh để cắt.
// Mặt trước (trang lẻ): 2510 CANDLE, "Một lời chúc dành cho", tên người nhận, QR chấm tròn, mắt đỏ, huy hiệu lửa giữa (lib/greetings/qr-art.ts, ≈ 32 mm, mức sửa lỗi H), mã chữ để gõ tay.
// Mặt sau (trang chẵn): nền đỏ rượu vang, logo, câu thương hiệu, tên miền — cột đảo ngược để in hai mặt lật cạnh dài trùng thẻ
import { Circle, Document, G, Image, Page, Path, Rect, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import "@/components/pdf/pdf-fonts";
import { QR_COLORS, qrArt } from "@/lib/greetings/qr-art";
import { formatCode, greetingUrl, siteHost, type Greeting } from "@/lib/greetings/types";

const MM = 72 / 25.4;
const TAG = { w: 55 * MM, h: 85 * MM };
const COLS = 3;
const PER_PAGE = 9;
const C = { cream: "#f7f2e8", wine: "#660b19", copper: "#876042", ink: "#2b241e", muted: "#8a8577", line: "#d9d2c4", soft: "#f3e6d8" };

const s = StyleSheet.create({
  // Lưới 3 cột cố định từ góc trên trái (lề hai bên bằng nhau): trang thiếu thẻ vẫn giữ đúng ô để mặt sau trùng mặt trước
  page: { fontFamily: "Body", flexDirection: "row", flexWrap: "wrap", alignContent: "flex-start", paddingHorizontal: (595.28 - COLS * TAG.w) / 2, paddingTop: (841.89 - 3 * TAG.h) / 2 },
  tag: { width: TAG.w, height: TAG.h, borderWidth: 0.4, borderColor: C.line, borderStyle: "dashed", alignItems: "center", paddingTop: 16, paddingBottom: 12, paddingHorizontal: 10 },
  hole: { width: 9, height: 9, borderRadius: 5, borderWidth: 0.6, borderColor: C.muted },
  brand: { fontSize: 7, letterSpacing: 2.4, color: C.wine, marginTop: 8 },
  to: { fontSize: 6.5, letterSpacing: 1.6, color: C.copper, marginTop: 14, textTransform: "uppercase" },
  name: { fontSize: 20, fontWeight: 600, color: C.wine, marginTop: 4, textAlign: "center", maxLines: 2 },
  qr: { marginTop: 10 },
  scan: { fontSize: 7, color: C.ink, marginTop: 8, textAlign: "center" },
  code: { fontSize: 8, letterSpacing: 1.6, color: C.muted, marginTop: "auto" },
  back: { backgroundColor: C.wine, justifyContent: "center", borderColor: C.wine },
  logo: { width: 96, height: 52, objectFit: "contain" },
  line: { fontSize: 13, color: C.soft, textAlign: "center", marginTop: 16, lineHeight: 1.3 },
  rule: { width: 28, height: 0.6, backgroundColor: C.soft, opacity: 0.6, marginVertical: 14 },
  host: { fontSize: 7, letterSpacing: 2, color: C.soft, textTransform: "uppercase" },
});

function Front({ g }: { g: Greeting }) {
  const { size, dots, eyes, logo } = qrArt(greetingUrl(g.code));
  const k = logo.scale;
  const side = 32 * MM;
  return (
    <View style={s.tag}>
      <View style={s.hole} />
      <Text style={s.brand}>2510 CANDLE</Text>
      <Text style={s.to}>Một lời chúc dành cho</Text>
      <Text style={[s.name, g.to.length > 12 ? { fontSize: 14 } : {}]}>{g.to}</Text>
      <View style={s.qr}>
        <Svg width={side} height={side} viewBox={`0 0 ${size} ${size}`}>
          <Rect x={0} y={0} width={size} height={size} rx={size * 0.07} fill={QR_COLORS.light} />
          <Path d={dots} fill={QR_COLORS.dark} />
          <Path d={eyes} fill={QR_COLORS.eye} fillRule="evenodd" />
          <Circle cx={logo.cx} cy={logo.cy} r={logo.r} fill={QR_COLORS.badge} />
          <G transform={`translate(${logo.cx - 12 * k} ${logo.cy - 12.4 * k}) scale(${k})`}>
            <Path d={logo.flame} fill={QR_COLORS.flame} />
            <Path d={logo.core} fill={QR_COLORS.core} />
          </G>
        </Svg>
      </View>
      <Text style={s.scan}>Mở camera, quét để đọc lời chúc</Text>
      <Text style={s.code}>{formatCode(g.code)}</Text>
    </View>
  );
}

function Back({ logo }: { logo: string }) {
  return (
    <View style={[s.tag, s.back]}>
      <Image src={logo} style={s.logo} />
      <Text style={s.line}>Thắp một ngọn,{"\n"}dịu cả ngày</Text>
      <View style={s.rule} />
      <Text style={s.host}>{siteHost()}</Text>
    </View>
  );
}

const chunk = <T,>(list: T[], n: number) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

export function QrTagsPdf({ greetings, logo }: { greetings: Greeting[]; logo: string }) {
  return (
    <Document title="Thẻ QR thiệp lời chúc" author="2510 Candle" creator="2510 Back Office" language="vi">
      {chunk(greetings, PER_PAGE).flatMap((page, i) => {
        // Mặt sau: đảo thứ tự trong từng hàng (lật cạnh dài), hàng thiếu thì đệm ô trống cho đúng vị trí
        const rows = chunk(page, COLS).map((r) => [...r, ...Array<null>(COLS - r.length).fill(null)].reverse());
        return [
          <Page key={`f${i}`} size="A4" style={s.page}>
            {page.map((g) => (
              <Front key={g.id} g={g} />
            ))}
          </Page>,
          <Page key={`b${i}`} size="A4" style={s.page}>
            {rows.flat().map((g, j) => (g ? <Back key={g.id} logo={logo} /> : <View key={`e${j}`} style={[s.tag, { borderWidth: 0 }]} />))}
          </Page>,
        ];
      })}
    </Document>
  );
}
