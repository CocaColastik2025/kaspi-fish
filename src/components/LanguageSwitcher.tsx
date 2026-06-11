"use client";

import { useRouter } from "next/navigation";
import type { Lang } from "@/lib/dictionaries";

/** Переключатель РУС / ҚАЗ: язык хранится в cookie, страница перерисовывается. */
export default function LanguageSwitcher({ current }: { current: Lang }) {
  const router = useRouter();

  function setLang(lang: Lang) {
    if (lang === current) return;
    document.cookie = `lang=${lang};path=/;max-age=31536000;samesite=lax`;
    router.refresh();
  }

  return (
    <div className="glass flex items-center rounded-xl p-1 text-xs font-bold">
      {(["ru", "kk"] as const).map((lang) => (
        <button
          key={lang}
          type="button"
          onClick={() => setLang(lang)}
          className={`rounded-lg px-2.5 py-1.5 transition ${
            current === lang
              ? "bg-caspian-400/25 text-caspian-200"
              : "text-white/45 hover:text-white/80"
          }`}
        >
          {lang === "ru" ? "РУС" : "ҚАЗ"}
        </button>
      ))}
    </div>
  );
}
