"use client";
// Trang sửa thiệp: đọc mã sửa sau dấu # → GET thiệp kèm X-Edit-Token. Còn nháp → form sửa; shop đã gắn đơn → chỉ xem (link trang người nhận)
import { useEffect, useState } from "react";
import { greetingEdit as t } from "@/content/greetings";
import { callGreetings, formatCode, normalizeCode, type Greeting } from "@/lib/greetings";
import { GreetingForm } from "./greeting-form";

type State = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ok"; greeting: Greeting; token: string };

export function GreetingEditor({ code, endpoint, siteUrl, zalo }: { code: string; endpoint: string; siteUrl: string; zalo: string | null }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  useEffect(() => {
    const token = decodeURIComponent(location.hash.slice(1));
    const load = token ? callGreetings<Greeting>(`${endpoint}/${normalizeCode(code)}`, { method: "GET", token }) : Promise.reject(new Error(t.noToken));
    load
      .then((g) => setState(g.editable === undefined ? { kind: "error", message: t.noToken } : { kind: "ok", greeting: g, token }))
      .catch((e: Error) => setState({ kind: "error", message: e.message }));
  }, [code, endpoint]);

  if (state.kind === "loading") return <p className="text-[14px] text-muted">{t.loading}</p>;
  if (state.kind === "error") return <p className="text-[14px] text-wine">{state.message}</p>;
  const g = state.greeting;
  if (!g.editable)
    return (
      <div className="max-w-[560px]">
        <p className="display text-[32px] text-ink">{formatCode(g.code)}</p>
        <p className="mt-3 text-[14px] leading-6 text-muted">{t.locked}</p>
        <a href={`/thiep/${g.code}`} className="mt-6 inline-block text-[12px] tracking-[0.14em] text-wine uppercase underline underline-offset-4">
          {t.view}
        </a>
      </div>
    );
  return (
    <>
      <p className="mb-10 text-[14px] text-muted">
        Mã thiệp <b className="tracking-[0.06em] text-ink">{formatCode(g.code)}</b>
      </p>
      <GreetingForm
        endpoint={endpoint}
        siteUrl={siteUrl}
        zalo={zalo}
        edit={{ code: g.code, token: state.token, createdAt: g.createdAt, card: { template: g.template, to: g.to, from: g.from, message: g.message, photos: g.photos } }}
      />
    </>
  );
}
