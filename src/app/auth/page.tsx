import { Suspense } from "react";
import { getLang } from "@/lib/i18n";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import AuthForm from "./AuthForm";

export const metadata = {
  title: "Вход — CaspiFish",
};

export default function AuthPage() {
  const lang = getLang();

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-sea-gradient px-4 py-10">
      {/* Декоративные блобы */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 -right-24 h-96 w-96 rounded-full bg-caspian-400/20 blur-3xl animate-float-slow" />
        <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-coral-500/15 blur-3xl animate-float" />
      </div>

      {/* Переключатель языка */}
      <div className="absolute right-4 top-4 z-20">
        <LanguageSwitcher current={lang} />
      </div>

      <Suspense fallback={null}>
        <AuthForm lang={lang} />
      </Suspense>
    </main>
  );
}
