// Mẫu theo dịp, bìa là ảnh chủ shop gửi (public/greeting/): E · Valentine (giấy kem, ruy băng, hoa baby — chữ vẽ bằng web) và F · Tết (phong bao lì xì đỏ, giữ nguyên chữ trong ảnh)
import type { GreetingCard } from "@/lib/greetings";
import { fit, MorePhotos, Pic, s } from "./parts";

const WINE = "#7a1a26";
const GOLD = "#e9c27a";

export function ValentineCover({ card }: { card: GreetingCard }) {
  return (
    <div className={`${s.page} ${s.cover} ${s.grain}`} style={{ background: "#e9e1d7" }}>
      <div
        className={s.abs}
        style={{ left: 16, right: 16, top: 92, aspectRatio: "1086/1448", background: "url(/greeting/valentine-bia.webp) center/cover", boxShadow: "0 18px 36px #5a3a2a33, 0 2px 4px #0002" }}
      >
        <div className={s.abs} style={{ left: "14.5%", top: "17%", color: WINE, font: "400 38px/1 var(--g-display)", letterSpacing: "-.02em" }}>
          Happy
          <div style={{ fontStyle: "italic", marginTop: 4 }}>
            Valentine’s <span style={{ fontStyle: "normal" }}>Day</span>
          </div>
        </div>
        <div className={s.abs} style={{ left: "15.5%", top: "37%", width: 22, height: 1, background: WINE }} />
        <div className={s.abs} style={{ left: "15.5%", top: "39.5%", color: WINE, font: "500 8px/2 var(--g-mono)", letterSpacing: ".28em" }}>
          MỘT CHÚT ẤM ÁP
          <br />
          CHO NGÀY CỦA ĐÔI TA
        </div>
        <div className={`${s.abs} ${s.script}`} style={{ left: "15%", top: "48%", maxWidth: "50%", color: "#5e0f1a", fontSize: fit(card.to, 30, 9), lineHeight: 1.1, transform: "rotate(-3deg)" }}>
          gửi {card.to}
        </div>
      </div>
      <div className={s.tapHint} style={{ bottom: 70, font: "400 13px var(--g-mono)", letterSpacing: ".14em", color: WINE }}>
        CHẠM ĐỂ MỞ THIỆP
      </div>
    </div>
  );
}

export function ValentineInside({ card }: { card: GreetingCard }) {
  const [first, ...more] = card.photos;
  return (
    <div className={`${s.page} ${s.inside} ${s.grain}`} style={{ background: "#f3ebe3", padding: "104px 42px 170px" }}>
      <div className={s.abs} style={{ inset: "58px 18px 26px", border: `1px solid ${WINE}99` }} />
      <div className={s.abs} style={{ left: 0, right: 0, top: 46, textAlign: "center" }}>
        <span style={{ background: "#f3ebe3", padding: "0 14px", font: "400 19px var(--g-display)", color: WINE }}>2510 Candle</span>
      </div>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
        <div style={{ font: "500 10px var(--g-mono)", letterSpacing: ".34em", color: WINE }}>GỬI {card.to.toUpperCase()}</div>
        <div style={{ width: 22, height: 1, background: WINE, margin: "14px 0 20px" }} />
        {first && <Pic src={first} style={{ width: "100%", height: 230, boxShadow: "0 0 0 6px #fbf7f1, 0 8px 18px #5a3a2a2e", marginBottom: 30 }} />}
        <div className={s.msg} style={{ font: "400 23px/1.5 var(--g-serif)", color: "#3a2a25" }}>
          {card.message}
        </div>
        <div className={s.script} style={{ fontSize: fit(card.from, 34, 12), color: WINE, marginTop: 14, transform: "rotate(-3deg)" }}>
          {card.from}
        </div>
        <MorePhotos photos={more} frame={{ boxShadow: "0 0 0 5px #fbf7f1, 0 6px 14px #5a3a2a2e" }} style={{ marginTop: 28, alignSelf: "stretch" }} />
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh trang trí nhỏ (6 KB), vẽ trong khung thiệp có tỉ lệ cố định */}
      <img src="/greeting/valentine-hoa.webp" alt="" className={s.abs} style={{ right: 4, bottom: 14, width: 200, transform: "rotate(-4deg)" }} />
    </div>
  );
}

export function TetCover({ card }: { card: GreetingCard }) {
  return (
    <div className={`${s.page} ${s.cover} ${s.grain}`} style={{ background: "radial-gradient(120% 80% at 50% 30%, #6e070b, #3a0306)" }}>
      <div
        className={s.abs}
        style={{ left: 16, right: 16, top: 84, aspectRatio: "1024/1536", background: "url(/greeting/tet-bia.webp) center/cover", boxShadow: "0 20px 40px #0008, 0 2px 4px #0005" }}
      >
        <div
          className={`${s.abs} ${s.script}`}
          style={{
            left: "20%",
            width: "46%",
            top: "65%",
            textAlign: "center",
            color: GOLD,
            fontSize: fit(card.to, 30, 9),
            lineHeight: 1.1,
            textShadow: "0 1px 0 #6a3a0a88",
            transform: "rotate(-3deg)",
          }}
        >
          gửi {card.to}
        </div>
      </div>
      <div className={s.tapHint} style={{ bottom: 48, font: "400 13px var(--g-mono)", letterSpacing: ".14em", color: GOLD }}>
        CHẠM ĐỂ MỞ LÌ XÌ
      </div>
    </div>
  );
}

const CORNERS: React.CSSProperties[] = [
  { left: 12, top: 52, borderRight: 0, borderBottom: 0 },
  { right: 12, top: 52, borderLeft: 0, borderBottom: 0 },
  { left: 12, bottom: 20, borderRight: 0, borderTop: 0 },
  { right: 12, bottom: 20, borderLeft: 0, borderTop: 0 },
];

export function TetInside({ card }: { card: GreetingCard }) {
  const [first, ...more] = card.photos;
  const frame = { boxShadow: "0 0 0 1px #d9a95b, 0 0 0 6px #900a0e, 0 0 0 7px #d9a95b88, 0 10px 22px #0006" };
  return (
    <div className={`${s.page} ${s.inside} ${s.grain}`} style={{ background: "#900a0e", padding: "150px 40px 210px" }}>
      <div className={s.abs} style={{ inset: "58px 18px 26px", border: "1px solid #d9a95bcc" }} />
      {CORNERS.map((c, i) => (
        <div key={i} className={s.corner} style={c} />
      ))}
      <div className={s.abs} style={{ left: 0, right: 0, top: 46, textAlign: "center" }}>
        <span style={{ background: "#900a0e", padding: "0 14px", font: "400 19px var(--g-display)", color: GOLD }}>2510 Candle</span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- nhành đào trang trí, vẽ trong khung thiệp có tỉ lệ cố định */}
      <img src="/greeting/tet-dao-tren.webp" alt="" className={s.abs} style={{ left: 0, top: 70, width: 190 }} />
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <div style={{ font: "500 10px var(--g-mono)", letterSpacing: ".34em", color: GOLD, marginLeft: 90 }}>GỬI {card.to.toUpperCase()}</div>
        {first && <Pic src={first} style={{ width: 200, height: 220, marginTop: 40, ...frame }} />}
        <div className={s.msg} style={{ font: "400 22px/1.5 var(--g-serif)", color: "#f6e3c4", marginTop: 30 }}>
          {card.message}
        </div>
        <div className={s.script} style={{ fontSize: fit(card.from, 32, 12), color: GOLD, marginTop: 12 }}>
          {card.from}
        </div>
        <MorePhotos photos={more} frame={frame} style={{ marginTop: 30, alignSelf: "stretch" }} />
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- nhành đào trang trí */}
      <img src="/greeting/tet-dao-duoi.webp" alt="" className={s.abs} style={{ right: 0, bottom: 0, width: 260 }} />
    </div>
  );
}
