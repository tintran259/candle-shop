// Mẫu A · Thư tay (phong bì kraft niêm sáp → giấy viết thư, ảnh polaroid dán băng keo) và B · Bưu thiếp (mặt ảnh → mặt sau có tem, dấu bưu điện, dòng kẻ)
import { cardDate, type GreetingCard } from "@/lib/greetings";
import { fit, MorePhotos, Pic, Postmark, s, Seal, Stamp } from "./parts";

const INK = "#2c3e66";
// Bưu thiếp không có ảnh thì mặt trước dùng ảnh hũ nến của shop
const SHOP_PHOTO = "/images/golden-hour.jpg";
const serial = (c: GreetingCard) => (c.code ? c.code.slice(-4) : "0000");

export function LetterCover({ card }: { card: GreetingCard }) {
  return (
    <div className={`${s.page} ${s.cover} ${s.desk}`}>
      <div className={s.env}>
        <div className={s.flap} />
        <Stamp style={{ right: 22, top: 20, transform: "rotate(3deg)" }} />
        <Postmark text="2510 CANDLE · ĐỔ TAY · THƯ TAY ·" center={cardDate(card.createdAt).replace(/\.20(\d\d)$/, ".$1")} color="#3a3a4a" style={{ right: 56, top: 46 }} />
        <div className={s.abs} style={{ left: 34, right: 30, bottom: 34, transform: "rotate(-1deg)" }}>
          <div style={{ font: "400 18px var(--g-hand)", color: "#5a4637", marginBottom: 2 }}>Gửi tới</div>
          <div className={s.script} style={{ fontSize: fit(card.to, 30, 14), color: "#3a2a22", lineHeight: 1.15 }}>
            {card.to}
          </div>
        </div>
      </div>
      <Seal style={{ left: "50%", top: 345, translate: "-50% 0" }} />
      <div className={s.tapHint} style={{ bottom: 70, color: "#e9dccb", font: "400 22px var(--g-hand)" }}>
        Chạm để mở thư
      </div>
    </div>
  );
}

export function LetterInside({ card }: { card: GreetingCard }) {
  const [first, ...more] = card.photos;
  return (
    <div className={`${s.page} ${s.inside} ${s.letter}`} style={{ display: "flex", flexDirection: "column", padding: "66px 28px 22px 30px" }}>
      <div style={{ alignSelf: "flex-end", font: "400 18px var(--g-hand)", color: "#5a6b8c" }}>Ngày {cardDate(card.createdAt)}</div>
      {first && (
        <div style={{ position: "relative", height: 300, marginTop: 14 }}>
          {more.map((p, i) => (
            <div
              key={i}
              className={s.polaroid}
              style={{ position: "absolute", left: 196 - i * 6, top: 26 + i * 70, width: 150, height: 178, padding: "9px 9px 30px", transform: `rotate(${i ? -3 : 7}deg)` }}
            >
              <Pic src={p} style={{ width: "100%", height: "100%" }} />
            </div>
          ))}
          <div className={s.polaroid} style={{ position: "absolute", left: 16, top: 10, width: 230, height: 270, transform: "rotate(-4deg)" }}>
            <Pic src={first} style={{ width: "100%", height: "100%" }} />
            <div className={s.abs} style={{ left: 0, right: 0, bottom: 12, textAlign: "center", font: "400 20px var(--g-hand)", color: "#4a3b30" }}>
              gửi {card.to} ♡
            </div>
          </div>
          <div className={s.tape} style={{ left: 88, top: -4, transform: "rotate(-8deg)" }} />
        </div>
      )}
      <div className={`${s.hand} ${s.msg}`} style={{ marginTop: first ? 18 : 40 }}>
        <div style={{ fontSize: 26, marginBottom: 6 }}>{card.to} ơi,</div>
        {card.message}
      </div>
      <div className={s.script} style={{ alignSelf: "flex-end", margin: "18px 8px 0 0", fontSize: fit(card.from, 34, 12), color: INK, transform: "rotate(-3deg)" }}>
        {card.from}
      </div>
      <div style={{ marginTop: "auto", paddingTop: 36, textAlign: "center", font: "400 11px var(--g-mono)", letterSpacing: ".14em", color: "#9a8f80" }}>ĐỔ TAY TẠI 2510 CANDLE</div>
    </div>
  );
}

export function PostcardCover({ card }: { card: GreetingCard }) {
  return (
    <div className={`${s.page} ${s.cover}`} style={{ background: "#2a2622" }}>
      <div className={s.abs} style={{ inset: "70px 22px 150px", background: "#f6f1e4", padding: "14px 14px 60px", boxShadow: "0 20px 40px #0007", transform: "rotate(1.5deg)" }}>
        <Pic src={card.photos[0] ?? SHOP_PHOTO} style={{ width: "100%", height: "100%", filter: "sepia(.15) contrast(.96)" }} />
        <div className={s.abs} style={{ left: 16, right: 70, bottom: 18, font: `400 ${fit(card.to, 21, 16)}px var(--g-hand)`, color: "#3a3029", whiteSpace: "nowrap", overflow: "hidden" }}>
          Gửi {card.to}
        </div>
        <div className={`${s.abs} ${s.mono}`} style={{ right: 16, bottom: 23, fontSize: 9 }}>
          Nº {serial(card)}
        </div>
      </div>
      <div className={s.tapHint} style={{ bottom: 70, color: "#e9dccb", font: "400 22px var(--g-hand)" }}>
        Chạm để lật bưu thiếp ↻
      </div>
    </div>
  );
}

export function PostcardInside({ card }: { card: GreetingCard }) {
  return (
    <div className={`${s.page} ${s.inside}`} style={{ background: "#2a2622", padding: "62px 18px 40px" }}>
      <div className={s.pcard} style={{ position: "relative", minHeight: 698, padding: "22px 20px 90px", boxShadow: "0 20px 40px #0007" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "1px solid #b9ad97", paddingBottom: 14 }}>
          <div>
            <div className={s.mono}>Bưu thiếp</div>
            <div className={s.mono} style={{ color: "#9a8f80", marginTop: 4, fontSize: 9 }}>
              Post card · 2510 Candle
            </div>
          </div>
          <Stamp style={{ position: "relative", transform: "rotate(2deg)" }} />
        </div>
        <Postmark text={`2510 CANDLE · ${cardDate(card.createdAt)} ·`} color="#7a1a26" style={{ right: 62, top: 40 }} lines />
        <div className={`${s.ruled} ${s.hand} ${s.msg}`} style={{ marginTop: 22, fontSize: 22, minHeight: 380 }}>
          {card.message}
          <div className={s.script} style={{ textAlign: "right", fontSize: fit(card.from, 30, 14), marginTop: 4 }}>
            — {card.from}
          </div>
        </div>
        <MorePhotos photos={card.photos.slice(1)} frame={{ border: "6px solid #fbf9f4", boxShadow: "0 3px 8px #0003" }} style={{ margin: "22px 0 8px" }} />
        <div className={s.abs} style={{ left: 20, right: 20, bottom: 22, borderTop: "1px solid #b9ad97", paddingTop: 12, display: "flex", gap: 10, alignItems: "baseline" }}>
          <span className={s.mono}>Gửi</span>
          <span style={{ font: "400 24px var(--g-hand)", color: INK, borderBottom: "1px dotted #9a8f80", flex: 1, minWidth: 0 }}>{card.to}</span>
        </div>
      </div>
    </div>
  );
}
