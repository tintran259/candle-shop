"use client";
// Màn hình sau khi tạo thiệp: mã thiệp + QR (mờ, chờ shop gắn đơn), chép mã / tải ảnh QR, 3 bước tiếp theo (gửi mã qua Zalo, lưu link sửa, thiệp mở).
// QR dẫn tới <web>/thiep/<mã>; thư viện qrcode tải riêng khi tới màn hình này
import Link from "next/link";
import { useEffect, useState } from "react";
import { greetingResult as t } from "@/content/greetings";
import { formatCode, type Greeting } from "@/lib/greetings";

const line = "inline-flex min-h-11 items-center justify-center border border-wine px-5 text-[11px] tracking-[0.14em] text-wine uppercase transition-colors hover:bg-wine hover:text-cream";

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function GreetingResult({ greeting, siteUrl, zalo, onAgain }: { greeting: Greeting & { token: string }; siteUrl: string; zalo: string | null; onAgain: () => void }) {
  const code = formatCode(greeting.code);
  const viewUrl = `${siteUrl}/thiep/${greeting.code}`;
  const editUrl = `${siteUrl}/loi-chuc/sua/${greeting.code}#${greeting.token}`;
  const [svg, setSvg] = useState("");
  const [done, setDone] = useState("");
  useEffect(() => {
    void import("qrcode").then((Q) => Q.toString(viewUrl, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#2b241e", light: "#ffffff" } }).then(setSvg));
  }, [viewUrl]);
  const flash = (key: string) => {
    setDone(key);
    setTimeout(() => setDone((d) => (d === key ? "" : d)), 2000);
  };
  const downloadQr = async () => {
    const Q = await import("qrcode");
    const a = document.createElement("a");
    a.href = await Q.toDataURL(viewUrl, { width: 1024, margin: 2, errorCorrectionLevel: "M" });
    a.download = `thiep-2510-${greeting.code}.png`;
    a.click();
  };
  const toZalo = async () => {
    await copy(t.zaloText(code));
    flash("zalo");
    if (zalo) window.open(zalo, "_blank", "noopener");
  };

  return (
    <div className="grid items-start gap-14 lg:grid-cols-[400px_minmax(0,1fr)] lg:gap-24">
      <div className="flex flex-col items-center gap-5 border border-divider bg-[#fbf9f4] px-8 py-10">
        <p className="eyebrow text-muted">{t.codeLabel}</p>
        <p className="display text-[44px] tracking-[0.08em] text-wine">{code}</p>
        <div className="relative size-[220px] bg-white p-3">
          {svg && <div aria-label={`Mã QR mở thiệp ${code}`} role="img" className="size-full opacity-35 blur-[1.5px] [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />}
          <p className="absolute inset-0 grid place-items-center px-6 text-center text-[13px] leading-5 text-ink">{t.pending}</p>
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={() => void copy(code).then(() => flash("code"))} className={line}>
            {done === "code" ? t.copied : t.copyCode}
          </button>
          <button type="button" onClick={() => void downloadQr()} className={line}>
            {t.downloadQr}
          </button>
        </div>
        <p className="text-center text-[12px] leading-5 text-muted">{t.keep}</p>
      </div>

      <div>
        <p className="eyebrow flex items-center gap-2 text-[#22783e]">
          <span aria-hidden>✓</span> {t.eyebrow}
        </p>
        <h2 className="display mt-4 text-[clamp(34px,4vw,54px)] leading-[1.08] text-wine">{t.title(greeting.to)}</h2>
        <p className="mt-5 max-w-[560px] text-[15px] leading-7 text-muted">{t.lead}</p>

        <ol className="mt-10 border-t border-rule">
          <Step n="01" title={t.step1.title} text={t.step1.text}>
            {zalo ? (
              <button type="button" onClick={() => void toZalo()} className="mt-4 inline-flex min-h-12 items-center bg-[#0068ff] px-6 text-[13px] font-medium text-white">
                {done === "zalo" ? t.copied : t.step1.button}
              </button>
            ) : (
              <Link href="/#contact" className={`mt-4 ${line}`}>
                {t.noZalo}
              </Link>
            )}
          </Step>
          <Step n="02" title={t.step2.title} text={t.step2.text}>
            <div className="mt-4 flex max-w-[560px]">
              <input readOnly value={editUrl} onFocus={(e) => e.target.select()} className="min-w-0 flex-1 border border-r-0 border-rule bg-[#fbf9f4] px-3 py-2.5 text-[13px] text-ink" />
              <button type="button" onClick={() => void copy(editUrl).then(() => flash("edit"))} className="bg-ink px-4 text-[12px] text-cream">
                {done === "edit" ? t.copied : t.step2.copy}
              </button>
            </div>
          </Step>
          <Step n="03" title={t.step3.title} text={t.step3.text}>
            <a href={editUrl} className="mt-3 inline-block text-[13px] text-wine underline underline-offset-4">
              {t.step3.view}
            </a>
          </Step>
        </ol>
        <button type="button" onClick={onAgain} className="mt-10 text-[11px] tracking-[0.14em] text-wine uppercase underline underline-offset-4">
          {t.again}
        </button>
      </div>
    </div>
  );
}

function Step({ n, title, text, children }: { n: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-6 border-b border-rule py-7">
      <span className="display text-[24px] text-copper">{n}</span>
      <div className="flex-1">
        <h3 className="text-[16px] font-medium text-ink">{title}</h3>
        <p className="mt-1 max-w-[560px] text-[14px] leading-6 text-muted">{text}</p>
        {children}
      </div>
    </li>
  );
}
