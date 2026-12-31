"use client";
// Form tạo / sửa thiệp lời chúc (/loi-chuc, /loi-chuc/sua/<mã>): chọn mẫu (modal catalog) → lời chúc → ảnh; xem trước dính bên phải (máy tính) hoặc bảng phủ (điện thoại).
// Tạo: POST /api/shop/greetings (ô bẫy bot + số mili giây từ lúc mở trang như form Liên hệ) → màn hình mã + QR. Sửa: PATCH kèm X-Edit-Token
import { useEffect, useState } from "react";
import { greetingEdit, greetingPage as t } from "@/content/greetings";
import { greetingFonts } from "@/lib/greeting-fonts";
import { callGreetings, LIMITS, rememberMine, type Greeting, type GreetingCard } from "@/lib/greetings";
import { lockScroll } from "@/lib/scroll-lock";
import { cx } from "@/components/ui/primitives";
import { CardPreview, PhotoField, SectionTitle } from "./form-parts";
import { GreetingResult } from "./greeting-result";
import { TemplateField } from "./template-catalog";

type Field = "to" | "from" | "message";
const blank: GreetingCard = { template: "thu-tay", to: "", from: "", message: "", photos: [] };
const check = (c: GreetingCard): Partial<Record<Field, string>> => ({
  ...(!c.to.trim() && { to: t.errors.to }),
  ...(!c.from.trim() && { from: t.errors.from }),
  ...(!c.message.trim() && { message: t.errors.message }),
});
const box = "w-full border bg-[#fbf9f4] px-4 py-3 text-[16px] text-ink outline-none transition-colors placeholder:text-field focus:border-wine";
const solid = "inline-flex min-h-13 items-center justify-center bg-wine px-8 text-[12px] tracking-[0.14em] text-cream uppercase transition-colors hover:bg-wine-dark disabled:opacity-60";

export type EditTarget = { code: string; token: string; card: GreetingCard; createdAt: string };

export function GreetingForm({ endpoint, siteUrl, zalo, edit }: { endpoint: string; siteUrl: string; zalo: string | null; edit?: EditTarget }) {
  const [card, setCard] = useState<GreetingCard>(edit?.card ?? blank);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [sending, setSending] = useState(false);
  const [fail, setFail] = useState("");
  const [saved, setSaved] = useState(false);
  const [inside, setInside] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [trap, setTrap] = useState("");
  const [openedAt] = useState(() => Date.now());
  const [made, setMade] = useState<(Greeting & { token: string }) | null>(null);
  useEffect(() => (sheet ? lockScroll() : undefined), [sheet]);

  const set = <K extends keyof GreetingCard>(k: K, v: GreetingCard[K]) => {
    setCard((c) => ({ ...c, [k]: v }));
    setSaved(false);
    if (k in errors) setErrors((e) => ({ ...e, [k]: undefined }));
  };
  // Xem trước khi chưa nhập: tên / lời chúc mẫu
  const shown: GreetingCard = {
    ...card,
    to: card.to.trim() || "Lan",
    from: card.from.trim() || "Minh",
    message: card.message.trim() || t.suggestions[0].text,
    code: edit?.code,
    createdAt: edit?.createdAt,
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = check(card);
    setErrors(errs);
    const first = (Object.keys(errs) as Field[])[0];
    if (first) return document.getElementById(`g-${first}`)?.focus();
    setSending(true);
    setFail("");
    try {
      if (edit) {
        const g = await callGreetings<Greeting>(`${endpoint}/${edit.code}`, { method: "PATCH", token: edit.token, body: card });
        setCard((c) => ({ ...c, photos: g.photos }));
        setSaved(true);
      } else {
        const g = await callGreetings<Greeting & { token: string }>(endpoint, { method: "POST", body: { ...card, website: trap, elapsed: Date.now() - openedAt } });
        rememberMine({ code: g.code, token: g.token, to: g.to, at: g.createdAt });
        setMade(g);
        window.scrollTo({ top: 0 });
      }
    } catch (err) {
      setFail((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  if (made)
    return (
      <GreetingResult
        greeting={made}
        siteUrl={siteUrl}
        zalo={zalo}
        onAgain={() => {
          setMade(null);
          setCard(blank);
        }}
      />
    );

  const field = (k: Field, label: string, extra?: React.ReactNode) => (
    <label htmlFor={`g-${k}`} className="mb-2 flex items-baseline justify-between text-[13px] text-ink">
      {label}
      {extra}
    </label>
  );
  const err = (k: Field) => errors[k] && <p className="mt-2 text-[12px] text-wine">{errors[k]}</p>;

  return (
    <form onSubmit={submit} noValidate className={cx(greetingFonts, "grid gap-14 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-20")}>
      <div>
        <SectionTitle n="01" title={t.sections.template} />
        <TemplateField value={card.template} card={shown} onChange={(id) => set("template", id)} />

        <div className="mt-16">
          <SectionTitle n="02" title={t.sections.words} />
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              {field("to", t.fields.to)}
              <input
                id="g-to"
                value={card.to}
                maxLength={LIMITS.to}
                placeholder={t.fields.toPlaceholder}
                onChange={(e) => set("to", e.target.value)}
                className={cx(box, errors.to ? "border-wine" : "border-rule")}
              />
              {err("to")}
            </div>
            <div>
              {field("from", t.fields.from)}
              <input
                id="g-from"
                value={card.from}
                maxLength={LIMITS.from}
                placeholder={t.fields.fromPlaceholder}
                onChange={(e) => set("from", e.target.value)}
                className={cx(box, errors.from ? "border-wine" : "border-rule")}
              />
              {err("from")}
            </div>
          </div>
          <div className="mt-5">
            {field(
              "message",
              t.fields.message,
              <em className="text-[12px] text-muted not-italic">
                {card.message.length} / {LIMITS.message}
              </em>,
            )}
            <textarea
              id="g-message"
              rows={6}
              value={card.message}
              maxLength={LIMITS.message}
              placeholder={t.fields.messagePlaceholder}
              onChange={(e) => set("message", e.target.value)}
              className={cx(box, "resize-y leading-7", errors.message ? "border-wine" : "border-rule")}
            />
            {err("message")}
          </div>
          <div className="mt-5">
            <p className="mb-2 flex justify-between text-[13px] text-ink">
              {t.suggestTitle} <em className="text-[12px] text-muted not-italic">{t.suggestNote}</em>
            </p>
            <div className="flex flex-wrap gap-2">
              {t.suggestions.map((sg) => (
                <button
                  key={sg.label}
                  type="button"
                  title={sg.text}
                  onClick={() => set("message", (card.message.trim() ? `${card.message.trim()} ${sg.text}` : sg.text).slice(0, LIMITS.message))}
                  className="rounded-full border border-rule px-4 py-2 text-[13px] text-ink transition-colors hover:border-wine hover:text-wine"
                >
                  {sg.label}…
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-16">
          <SectionTitle n="03" title={t.sections.photos} note={t.photosNote} />
          <PhotoField photos={card.photos} onChange={(p) => set("photos", p)} />
        </div>

        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden value={trap} onChange={(e) => setTrap(e.target.value)} className="absolute -left-[9999px] size-px opacity-0" />

        <div className="mt-14 flex flex-col gap-5 border-t border-rule pt-8 sm:flex-row sm:items-center">
          <div className="flex gap-3">
            <button type="button" onClick={() => setSheet(true)} className="inline-flex min-h-13 items-center border border-wine px-6 text-[12px] tracking-[0.14em] text-wine uppercase lg:hidden">
              {t.preview}
            </button>
            <button type="submit" disabled={sending} className={cx(solid, "flex-1 sm:flex-none")}>
              {sending ? t.sending : edit ? t.save : t.submit}
            </button>
          </div>
          <p role="status" className={cx("text-[12px] leading-5", fail ? "text-wine" : "text-muted")}>
            {fail || (saved ? greetingEdit.saved : t.trust)}
          </p>
        </div>
      </div>

      <aside className="hidden lg:block">
        <div className="sticky top-28">
          <CardPreview card={shown} inside={inside} onSide={setInside} />
        </div>
      </aside>

      {sheet && (
        <div role="dialog" aria-modal aria-label={t.preview} className="fixed inset-0 z-[70] overflow-y-auto bg-night/85 px-5 pt-5 pb-10 lg:hidden" onClick={() => setSheet(false)}>
          <div className="mx-auto max-w-[400px] bg-cream p-4" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setSheet(false)} className="mb-3 ml-auto block text-[12px] tracking-[0.14em] text-wine uppercase">
              {t.close} ×
            </button>
            <CardPreview card={shown} inside={inside} onSide={setInside} />
          </div>
        </div>
      )}
    </form>
  );
}
