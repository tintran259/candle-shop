// Mẫu C · Nhãn kraft (giấy kraft, dây gai, con dấu mực đỏ → phiếu đánh máy, ảnh ghim) và D · In nổi (giấy cotton mép xơ, ly 2510 in chìm, tên ép kim đỏ)
import { cardDate, type GreetingCard } from "@/lib/greetings";
import { deckle, EmbossCup, fit, MorePhotos, Pic, s } from "./parts";

const INK = "#2b241e";
const serial = (c: GreetingCard) => (c.code ? c.code.slice(-4) : "0000");

export function KraftCover({ card }: { card: GreetingCard }) {
  const name = card.to.toUpperCase();
  return (
    <div className={`${s.page} ${s.cover} ${s.kraft}`}>
      <div className={s.twine} style={{ top: 300, transform: "rotate(-6deg)" }} />
      <div className={s.twine} style={{ top: 318, transform: "rotate(-4deg)", opacity: 0.85 }} />
      <div className={`${s.abs} ${s.rubber}`} style={{ left: "50%", top: 150, translate: "-50% 0", transform: "rotate(-7deg)" }}>
        <svg aria-hidden width="230" height="230" viewBox="0 0 230 230">
          <defs>
            <path id="kraft-ring" d="M115 115m-86 0a86 86 0 1 1 172 0a86 86 0 1 1-172 0" />
          </defs>
          <g fill="none" stroke="currentColor">
            <circle cx="115" cy="115" r="108" strokeWidth="4" />
            <circle cx="115" cy="115" r="98" strokeWidth="1.6" />
            <circle cx="115" cy="115" r="62" strokeWidth="1.6" />
          </g>
          <text fontFamily="var(--g-mono)" fontWeight="500" fontSize="15" fill="currentColor" letterSpacing="3.4">
            <textPath href="#kraft-ring">MỘT LỜI CHÚC · ĐỔ TAY TẠI 2510 CANDLE ·</textPath>
          </text>
          <text x="115" y="104" textAnchor="middle" fontFamily="var(--g-serif)" fontStyle="italic" fontSize="22" fill="currentColor">
            gửi
          </text>
          <text x="115" y="140" textAnchor="middle" fontFamily="var(--g-serif)" fontWeight="600" fontSize={fit(name, 38, 6)} fill="currentColor">
            {name}
          </text>
        </svg>
      </div>
      <div className={`${s.abs} ${s.rubber}`} style={{ left: 40, top: 520, font: "500 15px var(--g-mono)", letterSpacing: ".2em", color: INK, transform: "rotate(1deg)" }}>
        Nº {serial(card)} · {cardDate(card.createdAt).replace(/\./g, "/")}
      </div>
      <div className={s.tapHint} style={{ bottom: 80 }}>
        <span
          style={{
            display: "inline-block",
            background: "#f4ecdc",
            padding: "10px 18px",
            font: "500 13px var(--g-mono)",
            letterSpacing: ".14em",
            color: INK,
            boxShadow: "0 2px 4px #0003",
            transform: "rotate(-1deg)",
          }}
        >
          CHẠM ĐỂ MỞ GÓI →
        </span>
      </div>
    </div>
  );
}

export function KraftInside({ card }: { card: GreetingCard }) {
  const [first, ...more] = card.photos;
  return (
    <div className={`${s.page} ${s.inside} ${s.kraft}`} style={{ padding: "70px 26px 130px" }}>
      <div className={s.slip} style={{ position: "relative", padding: "26px 24px 30px", boxShadow: "0 8px 20px #0003", transform: "rotate(-.8deg)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div className={s.mono} style={{ color: "#7a1a26" }}>
              Gửi:
            </div>
            <div style={{ font: `600 ${fit(card.to, 40, 8)}px/1.1 var(--g-serif)`, color: INK, marginTop: 2 }}>{card.to}</div>
            <div className={s.mono} style={{ marginTop: 14, fontSize: 10 }}>
              Ngày {cardDate(card.createdAt)}
            </div>
          </div>
          {first && (
            <div style={{ position: "relative", flex: "none", width: 130, height: 156, transform: "rotate(3deg)", boxShadow: "0 3px 8px #0003", border: "6px solid #fff" }}>
              <Pic src={first} style={{ width: "100%", height: "100%" }} />
              <div className={s.staple} style={{ left: 46, top: -8 }} />
            </div>
          )}
        </div>
        <div style={{ height: 1, background: INK, opacity: 0.35, margin: "24px 0 18px" }} />
        <div className={`${s.typed} ${s.msg}`}>{card.message}</div>
        <div style={{ height: 1, background: INK, opacity: 0.35, margin: "18px 0 12px" }} />
        <div className={s.mono}>
          Từ: <span style={{ font: `500 ${fit(card.from, 28, 12)}px var(--g-script)`, letterSpacing: 0, textTransform: "none", color: "#2c3e66" }}>{card.from}</span>
        </div>
      </div>
      <MorePhotos photos={more} frame={{ border: "6px solid #fff", boxShadow: "0 3px 8px #0003" }} style={{ marginTop: 30 }} />
      <div
        className={`${s.abs} ${s.rubber}`}
        style={{ right: 30, bottom: 52, transform: "rotate(-12deg)", border: "2.5px solid currentColor", padding: "6px 12px", font: "500 14px var(--g-mono)", letterSpacing: ".16em" }}
      >
        VỚI THƯƠNG MẾN
      </div>
    </div>
  );
}

export function EmbossCover({ card }: { card: GreetingCard }) {
  return (
    <div className={`${s.page} ${s.cover} ${s.cotton}`}>
      <div
        className={s.deckle}
        style={{
          position: "absolute",
          left: 34,
          right: 34,
          top: 110,
          bottom: 120,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: "96px 16px 0",
          clipPath: deckle(`${card.code ?? card.to}-bia`),
        }}
      >
        <EmbossCup size={150} />
        <div className={s.foil} style={{ font: `italic 500 ${fit(card.to, 58, 7)}px/1.15 var(--g-serif)`, marginTop: 50, textAlign: "center", paddingBottom: 4 }}>
          {card.to}
        </div>
        <div style={{ font: "500 11px var(--g-mono)", letterSpacing: ".3em", color: "#a39a8c", marginTop: 14 }}>MỘT LỜI CHÚC</div>
        <div style={{ marginTop: "auto", marginBottom: 28, font: "500 10px var(--g-mono)", letterSpacing: ".3em", color: "#b8b0a2" }}>2510 CANDLE</div>
      </div>
      <div className={s.tapHint} style={{ bottom: 62, font: "400 13px var(--g-mono)", letterSpacing: ".12em", color: "#8a8577" }}>
        CHẠM ĐỂ MỞ THIỆP
      </div>
    </div>
  );
}

export function EmbossInside({ card }: { card: GreetingCard }) {
  const [first, ...more] = card.photos;
  return (
    <div className={`${s.page} ${s.inside} ${s.cotton}`} style={{ padding: "66px 22px 40px" }}>
      <div
        className={s.deckle}
        style={{ minHeight: 694, padding: "40px 30px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", clipPath: deckle(`${card.code ?? card.to}-trong`) }}
      >
        <div style={{ font: "500 11px var(--g-mono)", letterSpacing: ".3em", color: "#a39a8c" }}>GỬI {card.to.toUpperCase()}</div>
        {first && <Pic src={first} style={{ width: 200, height: 240, marginTop: 26, boxShadow: "inset 0 0 0 1px #0001" }} />}
        <div className={s.msg} style={{ font: "400 23px/1.5 var(--g-serif)", color: "#3a332c", marginTop: 30 }}>
          {card.message}
        </div>
        <div className={s.foil} style={{ font: `italic 500 ${fit(card.from, 32, 14)}px var(--g-serif)`, marginTop: 18, paddingBottom: 4 }}>
          {card.from}
        </div>
        <MorePhotos photos={more} frame={{ boxShadow: "0 0 0 1px #0001, 0 4px 10px #0001" }} style={{ marginTop: 26 }} />
        <EmbossCup size={44} wick={false} style={{ marginTop: "auto", paddingTop: 24 }} />
      </div>
    </div>
  );
}
