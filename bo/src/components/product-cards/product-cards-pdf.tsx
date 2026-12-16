// Thẻ sản phẩm dạng PDF (docs/pages/product-cards.md) — mẫu A: A4 ngang, mỗi trang một sản phẩm. Vẽ bằng @react-pdf/renderer, chỉ tải khi bấm xuất.
// Trên: ảnh lớn bên trái; bên phải ảnh nhỏ (ảnh thứ hai) + khối nâu có logo. Dưới: dòng concept / danh mục, tên, giá (giá gốc gạch khi giảm),
// gạch dọc, bảng thông số (Kích thước, Trọng lượng, Nốt hương, Thời gian cháy, Loại sáp — trống thì bỏ dòng). Ảnh đã đổi sẵn sang JPEG đúng tỉ lệ khung
import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import "@/components/pdf/pdf-fonts";
import { formatMoney } from "@/lib/format";
import { CARD_BIG as BIG, CARD_PAGE as PAGE, CARD_SMALL as SMALL, type ProductCard } from "@/lib/product-cards";

const C = { page: "#efe8df", card: "#fffdf9", brown: "#6b5242", cream: "#f3e6da", ink: "#131313", soft: "#454545", muted: "#6b6b6b", line: "#e4dbd0", ember: "#7a3f17" };

const s = StyleSheet.create({
  page: { padding: 22, backgroundColor: C.page, fontFamily: "Body", color: C.ink },
  card: { flex: 1, backgroundColor: C.card, borderRadius: 16, padding: 18, gap: 18 },
  top: { flexDirection: "row", gap: 14, height: BIG.h },
  big: { width: BIG.w, height: BIG.h, borderRadius: 10, objectFit: "cover" },
  side: { flex: 1, gap: 14 },
  small: { width: SMALL.w, height: SMALL.h, borderRadius: 10, objectFit: "cover" },
  brand: { flex: 1, borderRadius: 10, backgroundColor: C.brown, alignItems: "center", justifyContent: "center", gap: 8 },
  logo: { width: 130, height: 71, objectFit: "contain" },
  tagline: { fontSize: 8, letterSpacing: 2.4, textTransform: "uppercase", color: C.cream },
  empty: { width: BIG.w, height: BIG.h, borderRadius: 10, backgroundColor: C.page, alignItems: "center", justifyContent: "center" },
  emptyText: { fontSize: 10, color: C.muted },
  bottom: { flex: 1, flexDirection: "row", alignItems: "center", paddingHorizontal: 20, gap: 26 },
  head: { flex: 1, gap: 6 },
  eyebrow: { fontSize: 8.5, fontWeight: 600, letterSpacing: 1.6, textTransform: "uppercase", color: C.ember },
  name: { fontSize: 30, fontWeight: 600, lineHeight: 1.1 },
  prices: { flexDirection: "row", alignItems: "flex-end", gap: 10, marginTop: 2 },
  price: { fontSize: 20, fontWeight: 600, color: C.ember },
  old: { fontSize: 11, color: C.muted, textDecoration: "line-through", marginBottom: 2 },
  rule: { width: 0.75, alignSelf: "stretch", marginVertical: 16, backgroundColor: C.line },
  specs: { flex: 1.15, gap: 9 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 14 },
  label: { fontSize: 10, color: C.soft },
  value: { fontSize: 10, fontWeight: 500, textAlign: "right", maxWidth: 210 },
});

export type ProductCardsPdfProps = { cards: ProductCard[]; logo: string; shop: string; tagline: string };

export function ProductCardsPdf({ cards, logo, shop, tagline }: ProductCardsPdfProps) {
  return (
    <Document title={`Thẻ sản phẩm ${shop}`} author={shop} creator="2510 Back Office" language="vi">
      {cards.map((c) => (
        <Page key={c.id} size={[PAGE.w, PAGE.h]} style={s.page}>
          <View style={s.card}>
            <View style={s.top}>
              {c.images[0] ? (
                <Image src={c.images[0]} style={s.big} />
              ) : (
                <View style={s.empty}>
                  <Text style={s.emptyText}>Chưa có ảnh</Text>
                </View>
              )}
              <View style={s.side}>
                {c.images[1] && <Image src={c.images[1]} style={s.small} />}
                <View style={s.brand}>
                  <Image src={logo} style={s.logo} />
                  {tagline && <Text style={s.tagline}>{tagline}</Text>}
                </View>
              </View>
            </View>
            <View style={s.bottom}>
              <View style={s.head}>
                {c.eyebrow && <Text style={s.eyebrow}>{c.eyebrow}</Text>}
                <Text style={s.name}>{c.name}</Text>
                <View style={s.prices}>
                  <Text style={s.price}>{formatMoney(c.price)}</Text>
                  {c.oldPrice && <Text style={s.old}>{formatMoney(c.oldPrice)}</Text>}
                </View>
              </View>
              {c.specs.length > 0 && (
                <>
                  <View style={s.rule} />
                  <View style={s.specs}>
                    {c.specs.map(([label, value]) => (
                      <View key={label} style={s.row}>
                        <Text style={s.label}>{label}</Text>
                        <Text style={s.value}>{value}</Text>
                      </View>
                    ))}
                  </View>
                </>
              )}
            </View>
          </View>
        </Page>
      ))}
    </Document>
  );
}
