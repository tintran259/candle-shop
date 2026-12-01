import { Circle, Link, Path, Rect, Svg, Text, View } from "@react-pdf/renderer";

// Dòng liên hệ ở dải đầu PDF (price-list-pdf.tsx): biểu tượng nét mảnh + chữ, bấm mở Zalo / Instagram

const ICON = 10;

// Điện thoại (nét, cùng màu chữ)
function PhoneIcon({ color }: { color: string }) {
  return (
    <Svg width={ICON} height={ICON} viewBox="0 0 24 24">
      <Path
        d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"
        stroke={color}
        strokeWidth={2}
        fill="none"
      />
    </Svg>
  );
}

// Logo Instagram dạng nét: khung bo góc, vòng tròn, chấm
function InstagramIcon({ color }: { color: string }) {
  return (
    <Svg width={ICON} height={ICON} viewBox="0 0 24 24">
      <Rect x={2.5} y={2.5} width={19} height={19} rx={5.5} ry={5.5} stroke={color} strokeWidth={2} fill="none" />
      <Circle cx={12} cy={12} r={4.3} stroke={color} strokeWidth={2} fill="none" />
      <Circle cx={17.4} cy={6.6} r={1.3} fill={color} />
    </Svg>
  );
}

export function ContactLine({ kind, text, href, color }: { kind: "phone" | "instagram"; text: string; href: string; color: string }) {
  return (
    <Link src={href} style={{ flexDirection: "row", alignItems: "center", gap: 5, textDecoration: "none" }}>
      <View>{kind === "phone" ? <PhoneIcon color={color} /> : <InstagramIcon color={color} />}</View>
      <Text style={{ fontSize: 8.5, fontWeight: 500, color }}>{text}</Text>
    </Link>
  );
}
