// Bảng giá sỉ dạng PDF kiểu menu (docs/pages/price-list.md) — vẽ bằng @react-pdf/renderer, chỉ tải khi bấm xuất (price-list-export.tsx).
// Tông thương hiệu: dải đầu nền nâu của logo, chữ kem, chữ Be Vietnam Pro (bo/public/fonts, OFL).
// Nến thơm: thẻ 2 cột (ảnh, tên, mô tả, giá lẻ / giá sỉ). Nguyên liệu: bảng gọn theo nhóm, giá kèm đơn vị.
// Ảnh đã đổi sẵn sang JPEG data URL (react-pdf không đọc WebP)
import { Document, Font, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatMoney } from "@/lib/format";
import { ContactLine } from "./price-list-pdf-contact";
import type { PriceRow, PriceSection } from "@/lib/price-list";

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

// Màu thương hiệu. brown: nâu chủ đạo của logo (logo-2510-icon.png) — nền dải đầu trang; chữ kem trên nền này ~4,4–4,7 : 1
const C = {
  brown: "#866142",
  brownLine: "#a98767",
  cream: "#f6f0e6",
  creamSoft: "#ece2d2",
  ink: "#1f1d18",
  muted: "#7a7268",
  line: "#e9e2d8",
  ember: "#b5652e",
  emberDark: "#7a3f17",
  emberLight: "#fbf1e8",
  card: "#fcfaf6",
};
const PAD = 40;

const s = StyleSheet.create({
  page: { paddingTop: PAD, paddingBottom: 60, paddingHorizontal: PAD, fontFamily: "Body", fontSize: 9, color: C.ink, backgroundColor: "#fff" },
  // Dải đầu trang (chỉ trang 1): tràn hết mép giấy
  band: { marginTop: -PAD, marginHorizontal: -PAD, paddingVertical: 26, paddingHorizontal: PAD, backgroundColor: C.brown, flexDirection: "row", alignItems: "center", gap: 18 },
  logo: { width: 92, height: 50, objectFit: "contain" },
  bandRule: { width: 0.75, alignSelf: "stretch", backgroundColor: C.brownLine },
  eyebrow: { fontSize: 7.5, letterSpacing: 2, textTransform: "uppercase", color: C.creamSoft },
  title: { marginTop: 2, fontWeight: 600, fontSize: 22, color: C.cream, lineHeight: 1.1 },
  bandInfo: { marginLeft: "auto", alignItems: "flex-end", gap: 4, maxWidth: 170 },
  bandInfoText: { fontSize: 8, color: C.creamSoft, textAlign: "right" },
  // Dòng điều kiện
  terms: { marginTop: 18, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 8, backgroundColor: C.emberLight },
  termsBadge: { paddingVertical: 3, paddingHorizontal: 8, borderRadius: 10, backgroundColor: C.ember, color: "#fff", fontWeight: 600, fontSize: 8.5 },
  termsText: { flex: 1, color: C.emberDark, fontSize: 8.5, lineHeight: 1.4 },
  // Tiêu đề phần
  section: { marginTop: 22 },
  sectionHead: { flexDirection: "row", alignItems: "flex-end", paddingBottom: 6, marginBottom: 10, borderBottomWidth: 0.75, borderBottomColor: C.ember },
  sectionTitle: { fontWeight: 600, fontSize: 14, color: C.ink, lineHeight: 1 },
  sectionCount: { marginLeft: "auto", fontSize: 7.5, letterSpacing: 1, textTransform: "uppercase", color: C.muted },
  // Thẻ nến thơm: 2 cột
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  card: { width: "48.8%", flexDirection: "row", gap: 10, padding: 9, marginBottom: 9, borderRadius: 8, borderWidth: 0.75, borderColor: C.line, backgroundColor: C.card },
  cardImg: { width: 62, height: 62, borderRadius: 6, objectFit: "cover" },
  cardImgEmpty: { width: 62, height: 62, borderRadius: 6, backgroundColor: C.emberLight },
  cardBody: { flex: 1 },
  cardName: { fontWeight: 600, fontSize: 10, lineHeight: 1.3, color: C.ink },
  cardMeta: { marginTop: 2, fontSize: 7, lineHeight: 1.35, color: C.muted },
  cardPrices: { marginTop: "auto", paddingTop: 5, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  priceLabel: { fontSize: 6.5, letterSpacing: 0.8, textTransform: "uppercase", color: C.muted },
  retail: { fontSize: 8.5, color: C.muted },
  wholesale: { fontSize: 12, fontWeight: 600, color: C.ember },
  // Bảng nguyên liệu
  groupTitle: { marginTop: 8, marginBottom: 2, fontSize: 8, fontWeight: 600, letterSpacing: 1.2, textTransform: "uppercase", color: C.emberDark },
  th: { flexDirection: "row", paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: C.line, fontSize: 6.5, letterSpacing: 0.8, textTransform: "uppercase", color: C.muted },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 5, borderBottomWidth: 0.5, borderBottomColor: C.line },
  rowImg: { width: 30, height: 30, marginRight: 10, borderRadius: 5, objectFit: "cover" },
  rowImgEmpty: { width: 30, height: 30, marginRight: 10, borderRadius: 5, backgroundColor: C.emberLight, alignItems: "center", justifyContent: "center" },
  rowImgLetter: { fontWeight: 600, fontSize: 11, color: C.ember },
  rowName: { flex: 1, paddingRight: 8 },
  rowTitle: { fontSize: 9, fontWeight: 500 },
  rowMeta: { fontSize: 7, color: C.muted },
  col: { width: 92, textAlign: "right" },
  colRetail: { fontSize: 8.5, color: C.muted },
  colWholesale: { fontSize: 9.5, fontWeight: 600, color: C.ember },
  unit: { fontSize: 6.5, color: C.muted },
  // Chân trang
  footer: {
    position: "absolute",
    bottom: 26,
    left: PAD,
    right: PAD,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 6,
    borderTopWidth: 0.5,
    borderTopColor: C.line,
    fontSize: 7,
    color: C.muted,
  },
});

export type PriceListPdfProps = {
  title: string;
  date: string;
  discount: number;
  shop: { name: string; phone?: string; address?: string; instagram?: string };
  // Logo sáng (đặt trên dải tối)
  logo: string;
  note?: string;
  sections: PriceSection[];
};

function ProductCard({ r }: { r: PriceRow }) {
  return (
    <View style={s.card} wrap={false}>
      {r.image ? <Image src={r.image} style={s.cardImg} /> : <View style={s.cardImgEmpty} />}
      <View style={s.cardBody}>
        <Text style={s.cardName}>{r.name}</Text>
        {r.meta && <Text style={s.cardMeta}>{r.meta}</Text>}
        <View style={s.cardPrices}>
          <View>
            <Text style={s.priceLabel}>Giá lẻ</Text>
            <Text style={s.retail}>{formatMoney(r.retail)}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.priceLabel}>Giá sỉ</Text>
            <Text style={s.wholesale}>{formatMoney(r.wholesale)}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function MaterialRow({ r }: { r: PriceRow }) {
  return (
    <View style={s.row} wrap={false}>
      {/* Ảnh chính trong Kho; chưa có ảnh thì ô nhạt + chữ cái đầu */}
      {r.image ? (
        <Image src={r.image} style={s.rowImg} />
      ) : (
        <View style={s.rowImgEmpty}>
          <Text style={s.rowImgLetter}>{r.name.trim()[0]?.toUpperCase()}</Text>
        </View>
      )}
      <View style={s.rowName}>
        <Text style={s.rowTitle}>{r.name}</Text>
        {r.meta && <Text style={s.rowMeta}>{r.meta}</Text>}
      </View>
      <Text style={[s.col, s.colRetail]}>
        {formatMoney(r.retail)}
        {r.unit && <Text style={s.unit}> / {r.unit}</Text>}
      </Text>
      <Text style={[s.col, s.colWholesale]}>
        {formatMoney(r.wholesale)}
        {r.unit && <Text style={s.unit}> / {r.unit}</Text>}
      </Text>
    </View>
  );
}

export function PriceListPdf({ title, date, discount, shop, logo, note, sections }: PriceListPdfProps) {
  // Phần đầu là nến thơm (thẻ); các phần sau là nhóm nguyên liệu (bảng) — gom dưới một tiêu đề "Nguyên liệu"
  const products = sections.find((x) => x.title === "Nến thơm");
  const groups = sections.filter((x) => x !== products);
  const materialCount = groups.reduce((n, g) => n + g.rows.length, 0);
  return (
    <Document title={title} author={shop.name} creator="2510 Back Office" language="vi">
      <Page size="A4" style={s.page}>
        <View style={s.band}>
          <Image src={logo} style={s.logo} />
          <View style={s.bandRule} />
          <View>
            <Text style={s.eyebrow}>{shop.name} · Dành cho khách sỉ</Text>
            <Text style={s.title}>{title}</Text>
          </View>
          <View style={s.bandInfo}>
            <Text style={[s.bandInfoText, { marginBottom: 2 }]}>Cập nhật {date}</Text>
            {shop.phone && <ContactLine kind="phone" text={shop.phone} href={`https://zalo.me/${shop.phone.replace(/\D/g, "")}`} color={C.cream} />}
            {shop.instagram && <ContactLine kind="instagram" text={`@${shop.instagram}`} href={`https://instagram.com/${shop.instagram}`} color={C.cream} />}
            {shop.address && <Text style={s.bandInfoText}>{shop.address}</Text>}
          </View>
        </View>

        <View style={s.terms}>
          <Text style={s.termsBadge}>Sỉ −{discount}%</Text>
          <Text style={s.termsText}>
            Giá sỉ đã giảm {discount}% so với giá lẻ. Giá tính bằng VNĐ{note ? ` · ${note}` : "."}
          </Text>
        </View>

        {products && (
          <View style={s.section}>
            <View style={s.sectionHead} minPresenceAhead={90}>
              <Text style={s.sectionTitle}>Nến thơm</Text>
              <Text style={s.sectionCount}>{products.rows.length} mẫu</Text>
            </View>
            <View style={s.grid}>
              {products.rows.map((r) => (
                <ProductCard key={r.id} r={r} />
              ))}
            </View>
          </View>
        )}

        {groups.length > 0 && (
          <View style={s.section}>
            <View style={s.sectionHead} minPresenceAhead={80}>
              <Text style={s.sectionTitle}>Nguyên liệu</Text>
              <Text style={s.sectionCount}>{materialCount} mặt hàng</Text>
            </View>
            {groups.map((g) => (
              <View key={g.title}>
                <Text style={s.groupTitle} minPresenceAhead={50}>
                  {g.title}
                </Text>
                <View style={s.th}>
                  <Text style={{ flex: 1, paddingLeft: 40 }}>Tên</Text>
                  <Text style={s.col}>Giá lẻ</Text>
                  <Text style={s.col}>Giá sỉ</Text>
                </View>
                {g.rows.map((r) => (
                  <MaterialRow key={r.id} r={r} />
                ))}
              </View>
            ))}
          </View>
        )}

        <View style={s.footer} fixed>
          <Text>
            {shop.name}
            {shop.phone ? ` · ${shop.phone}` : ""} · {title}
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Trang ${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
