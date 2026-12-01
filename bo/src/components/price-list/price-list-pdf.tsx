// Bảng giá sỉ dạng PDF kiểu menu (docs/pages/price-list.md) — vẽ bằng @react-pdf/renderer, chỉ tải khi bấm xuất (price-list-export.tsx).
// Tông thương hiệu: dải đầu nền nâu của logo, chữ kem, chữ Be Vietnam Pro (bo/public/fonts, OFL).
// Concept (lên đầu) rồi Nến thơm: danh sách dạng bảng (ảnh, tên, mô tả, giá lẻ / giá sỉ). Nguyên liệu: bảng gọn theo nhóm, giá kèm đơn vị.
// Ảnh đã đổi sẵn sang JPEG data URL (react-pdf không đọc WebP)
import { Document, Font, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatMoney } from "@/lib/format";
import { Fragment } from "react";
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
  sectionEyebrow: { marginBottom: 3, fontSize: 7, letterSpacing: 1.2, textTransform: "uppercase", color: C.ember },
  sectionCount: { marginLeft: "auto", fontSize: 7.5, letterSpacing: 1, textTransform: "uppercase", color: C.muted },
  // Bảng (nến thơm + nguyên liệu)
  groupTitle: { marginTop: 8, marginBottom: 2, fontSize: 8, fontWeight: 600, letterSpacing: 1.2, textTransform: "uppercase", color: C.emberDark },
  th: { flexDirection: "row", paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: C.line, fontSize: 6.5, letterSpacing: 0.8, textTransform: "uppercase", color: C.muted },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 5, borderBottomWidth: 0.5, borderBottomColor: C.line },
  rowImg: { width: 30, height: 30, marginRight: 10, borderRadius: 5, objectFit: "cover" },
  rowImgEmpty: { width: 30, height: 30, marginRight: 10, borderRadius: 5, backgroundColor: C.emberLight, alignItems: "center", justifyContent: "center" },
  rowImgLetter: { fontWeight: 600, fontSize: 11, color: C.ember },
  // Dòng nến thơm: ảnh to hơn, tên đậm hơn
  rowImgLg: { width: 44, height: 44, borderRadius: 6 },
  rowTitleLg: { fontSize: 10, fontWeight: 600 },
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

function TableHead({ first, indent }: { first: string; indent: number }) {
  return (
    <View style={s.th}>
      <Text style={{ flex: 1, paddingLeft: indent }}>{first}</Text>
      <Text style={s.col}>Giá lẻ</Text>
      <Text style={s.col}>Giá sỉ</Text>
    </View>
  );
}

// Một dòng bảng giá: ảnh (sản phẩm / ảnh chính trong Kho; chưa có thì ô nhạt + chữ cái đầu), tên + dòng phụ, Giá lẻ, Giá sỉ. lg: dòng nến thơm
function PriceLine({ r, lg }: { r: PriceRow; lg?: boolean }) {
  return (
    <View style={s.row} wrap={false}>
      {r.image ? (
        <Image src={r.image} style={lg ? [s.rowImg, s.rowImgLg] : s.rowImg} />
      ) : (
        <View style={lg ? [s.rowImgEmpty, s.rowImgLg] : s.rowImgEmpty}>
          <Text style={s.rowImgLetter}>{r.name.trim()[0]?.toUpperCase()}</Text>
        </View>
      )}
      <View style={s.rowName}>
        <Text style={lg ? s.rowTitleLg : s.rowTitle}>{r.name}</Text>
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

// Mọi khối nằm thẳng trong Page (không bọc lồng — react-pdf ngắt trang khối lồng bị chồng dòng).
// Tiêu đề phần / nhóm + dòng đầu tiên chung một khối không ngắt trang → tiêu đề không nằm lẻ cuối trang
export function PriceListPdf({ title, date, discount, shop, logo, note, sections }: PriceListPdfProps) {
  // Phần sản phẩm (bảng): từng concept trước, rồi Nến thơm; các phần sau là nhóm nguyên liệu (bảng) — gom dưới một tiêu đề "Nguyên liệu"
  const products = sections.filter((x) => x.kind !== "material");
  const groups = sections.filter((x) => x.kind === "material");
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

        {products.map((sec) => (
          <Fragment key={sec.title}>
            <View wrap={false} style={s.section}>
              <View style={s.sectionHead}>
                <View>
                  {sec.kind === "concept" && <Text style={s.sectionEyebrow}>Concept{sec.subtitle ? ` · ${sec.subtitle}` : ""}</Text>}
                  <Text style={s.sectionTitle}>{sec.title}</Text>
                </View>
                <Text style={s.sectionCount}>{sec.rows.length} mẫu</Text>
              </View>
              <TableHead first="Sản phẩm" indent={54} />
              <PriceLine r={sec.rows[0]} lg />
            </View>
            {sec.rows.slice(1).map((r) => (
              <PriceLine key={r.id} r={r} lg />
            ))}
          </Fragment>
        ))}

        {groups.map((g, i) => (
          <Fragment key={g.title}>
            <View wrap={false} style={i === 0 ? s.section : undefined}>
              {i === 0 && (
                <View style={s.sectionHead}>
                  <Text style={s.sectionTitle}>Nguyên liệu</Text>
                  <Text style={s.sectionCount}>{materialCount} mặt hàng</Text>
                </View>
              )}
              <Text style={s.groupTitle}>{g.title}</Text>
              <TableHead first="Tên" indent={40} />
              <PriceLine r={g.rows[0]} />
            </View>
            {g.rows.slice(1).map((r) => (
              <PriceLine key={r.id} r={r} />
            ))}
          </Fragment>
        ))}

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
