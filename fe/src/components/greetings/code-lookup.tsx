"use client";
// Ô nhập mã thiệp: nhận "k7qm 2x9p" / "K7QM-2X9P", đúng 8 ký tự thì mở /thiep/<mã>
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { greetingLookup as t } from "@/content/greetings";
import { normalizeCode } from "@/lib/greetings";

export function CodeLookup() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  return (
    <form
      className="mt-10"
      onSubmit={(e) => {
        e.preventDefault();
        const code = normalizeCode(value);
        if (code.length !== 8) return setError(true);
        router.push(`/thiep/${code}`);
      }}
    >
      <label htmlFor="g-code" className="sr-only">
        {t.label}
      </label>
      <input
        id="g-code"
        value={value}
        autoComplete="off"
        autoCapitalize="characters"
        placeholder="K7QM-2X9P"
        onChange={(e) => {
          setValue(e.target.value);
          setError(false);
        }}
        className="w-full border border-rule bg-[#fbf9f4] px-4 py-4 text-center text-[24px] tracking-[0.12em] text-ink uppercase outline-none focus:border-wine"
      />
      {error && <p className="mt-2 text-[12px] text-wine">{t.invalid}</p>}
      <button type="submit" className="mt-5 inline-flex min-h-13 w-full items-center justify-center bg-wine text-[12px] tracking-[0.14em] text-cream uppercase hover:bg-wine-dark">
        {t.submit}
      </button>
      <Link href="/loi-chuc" className="mt-8 inline-block text-[13px] text-wine underline underline-offset-4">
        {t.create}
      </Link>
    </form>
  );
}
