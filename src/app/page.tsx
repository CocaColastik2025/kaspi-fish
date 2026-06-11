import Link from "next/link";
import {
  Fish,
  ShieldCheck,
  ShoppingBag,
  ArrowRight,
  Sparkles,
  QrCode,
  Map,
  BookOpen,
  LogIn,
  Anchor,
} from "lucide-react";
import { DICT } from "@/lib/dictionaries";
import { getLang } from "@/lib/i18n";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const ROLE_META = [
  {
    href: "/auth?role=fisherman",
    icon: Fish,
    num: "01",
    iconBg: "bg-caspian-400/20 text-caspian-300",
    glow: "hover:shadow-glow-caspian",
    delay: "0.1s",
  },
  {
    href: "/auth?role=inspector",
    icon: ShieldCheck,
    num: "02",
    iconBg: "bg-deep-300/20 text-deep-200",
    glow: "hover:shadow-glow-caspian",
    delay: "0.22s",
  },
  {
    href: "/auth?role=buyer",
    icon: ShoppingBag,
    num: "03",
    iconBg: "bg-coral-400/20 text-coral-300",
    glow: "hover:shadow-glow-coral",
    delay: "0.34s",
  },
];

const BADGE_ICONS = [Sparkles, Map, QrCode];

export default function HomePage() {
  const lang = getLang();
  const t = DICT[lang];

  return (
    <main className="relative min-h-screen overflow-hidden bg-sea-gradient">
      {/* Декоративные блобы */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-caspian-400/15 blur-3xl animate-float-slow" />
        <div className="absolute top-1/3 -right-32 h-[28rem] w-[28rem] rounded-full bg-coral-500/10 blur-3xl animate-float" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-6 pt-8">
        {/* Навбар */}
        <header className="flex items-center justify-between gap-3 animate-fade-in-up">
          <div className="flex items-center gap-3">
            <div className="glass flex h-12 w-12 items-center justify-center rounded-2xl">
              <Fish className="h-6 w-6 text-caspian-300" />
            </div>
            <div>
              <p className="font-display text-lg font-bold tracking-tight">
                Caspi<span className="text-caspian-300">Fish</span>
              </p>
              <p className="text-[11px] uppercase tracking-[0.2em] text-white/40">
                {t.common.region}
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-3">
            <LanguageSwitcher current={lang} />
            <Link
              href="/fish"
              className="glass hidden items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white/75 transition hover:bg-white/15 hover:text-white sm:flex"
            >
              <BookOpen className="h-4 w-4 text-caspian-300" />
              {t.common.fishPedia}
            </Link>
            <Link
              href="/auth"
              className="btn-coral flex items-center gap-2 !px-5 !py-2.5 text-sm"
            >
              <LogIn className="h-4 w-4" />
              {t.common.login}
            </Link>
          </nav>
        </header>

        {/* Хиро с волнами */}
        <section className="relative pb-44 pt-20 text-center sm:pt-28">
          <p
            className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.35em] text-caspian-300/80 animate-fade-in-up"
            style={{ animationDelay: "0.05s" }}
          >
            <Anchor className="h-3.5 w-3.5" />
            {t.landing.overline}
          </p>
          <h1
            className="mx-auto mt-6 max-w-4xl text-3xl font-bold leading-snug sm:text-5xl sm:leading-tight animate-fade-in-up"
            style={{ animationDelay: "0.12s" }}
          >
            {t.landing.heroA}
            <span className="text-sea-gradient">{t.landing.heroAccent}</span>
            {t.landing.heroB}
          </h1>
          <p
            className="mx-auto mt-6 max-w-2xl text-lg text-white/60 animate-fade-in-up"
            style={{ animationDelay: "0.2s" }}
          >
            {t.landing.sub}
          </p>

          {/* Фичи-бейджи */}
          <div
            className="mt-9 flex flex-wrap items-center justify-center gap-3 animate-fade-in-up"
            style={{ animationDelay: "0.28s" }}
          >
            {t.landing.badges.map((text, i) => {
              const Icon = BADGE_ICONS[i] ?? Sparkles;
              return (
                <div
                  key={text}
                  className="glass flex items-center gap-2 rounded-full px-4 py-2 text-sm text-white/75"
                >
                  <Icon className="h-4 w-4 text-caspian-300" />
                  {text}
                </div>
              );
            })}
          </div>

          {/* Волны */}
          <div className="waves" aria-hidden>
            <div className="wave wave-back" />
            <div className="wave wave-mid" />
            <div className="wave wave-front" />
          </div>
        </section>

        {/* Статистика */}
        <section className="glass-card grid grid-cols-2 gap-6 p-8 sm:grid-cols-4 animate-fade-in-up">
          {t.landing.stats.map(({ value, label }) => (
            <div key={label} className="text-center">
              <p className="font-display text-3xl font-bold text-caspian-300">
                {value}
              </p>
              <p className="mt-1.5 text-xs text-white/50">{label}</p>
            </div>
          ))}
        </section>

        {/* Орнамент-разделитель */}
        <div className="ornament-divider mx-auto mt-14 max-w-md opacity-70" />

        {/* Выбор роли */}
        <h2 className="mt-6 text-center text-2xl font-bold sm:text-3xl">
          {t.landing.whoTitle}
        </h2>

        <section className="mt-10 grid grid-cols-1 gap-6 pb-16 md:grid-cols-3">
          {ROLE_META.map(({ href, icon: Icon, num, iconBg, glow, delay }, i) => {
            const role = t.landing.roles[i];
            return (
              <Link
                key={role.title}
                href={href}
                className={`glass-card group flex flex-col p-8 animate-fade-in-up ${glow}`}
                style={{ animationDelay: delay }}
              >
                <div className="flex items-start justify-between">
                  <div
                    className={`flex h-16 w-16 items-center justify-center rounded-2xl ${iconBg} transition-transform duration-300 group-hover:scale-110`}
                  >
                    <Icon className="h-8 w-8" />
                  </div>
                  <span className="font-display text-3xl font-bold text-white/10 transition group-hover:text-caspian-300/30">
                    {num}
                  </span>
                </div>
                <h3 className="mt-6 text-xl font-bold sm:text-2xl">
                  {role.title}
                </h3>
                <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-white/40">
                  {role.subtitle}
                </p>
                <p className="mt-4 flex-1 text-sm leading-relaxed text-white/60">
                  {role.description}
                </p>
                <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-caspian-300 transition-all duration-300 group-hover:gap-3.5">
                  {t.landing.loginAs.replace("{role}", role.title.toLowerCase())}
                  <ArrowRight className="h-4 w-4" />
                </div>
              </Link>
            );
          })}
        </section>

        {/* Футер */}
        <footer className="pb-8 text-center animate-fade-in-up">
          <div className="ornament-divider mx-auto max-w-xs opacity-40" />
          <p className="mt-4 text-xs text-white/35">{t.landing.footer}</p>
        </footer>
      </div>
    </main>
  );
}
