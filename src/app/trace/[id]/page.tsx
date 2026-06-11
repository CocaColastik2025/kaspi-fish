import { notFound } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import {
  Fish,
  ShieldCheck,
  Anchor,
  Megaphone,
  Leaf,
  Star,
  MapPin,
  Mic,
  MessageCircle,
  CheckCircle2,
  Scale,
  Banknote,
  CalendarDays,
  Waves,
  BookOpen,
  ShoppingBag,
} from "lucide-react";
import { createSupabaseServer } from "@/lib/supabase";
import { CASPIAN_FISH } from "@/lib/fish-data";
import { DICT } from "@/lib/dictionaries";
import { getLang } from "@/lib/i18n";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import type { Catch, Seller } from "@/types/db";

export const metadata = {
  title: "Паспорт партии — CaspiFish",
};

interface TraceCatch extends Catch {
  seller: Pick<
    Seller,
    | "company_name"
    | "region"
    | "eco_rating"
    | "license_status"
    | "license_number"
    | "verified_at"
  > | null;
  zone: { name: string } | null;
}

const SOURCE_ICONS: Record<string, typeof Mic> = {
  voice: Mic,
  whatsapp: MessageCircle,
  manual: Megaphone,
};

/** Печать "Легальный улов" — как штамп на настоящем документе. */
function VerifiedStamp({ line1, line2 }: { line1: string; line2: string }) {
  return (
    <div className="absolute right-4 top-4 z-10 flex h-28 w-28 -rotate-12 items-center justify-center rounded-full border-[3px] border-dashed border-emerald-300/80 bg-emerald-500/15 shadow-[0_0_30px_rgba(52,211,153,0.25)] backdrop-blur-sm">
      <div className="flex h-[5.6rem] w-[5.6rem] flex-col items-center justify-center gap-0.5 rounded-full border border-emerald-300/60 text-center">
        <ShieldCheck className="h-5 w-5 text-emerald-300" />
        <p className="font-display text-[9px] font-bold leading-tight text-emerald-200">
          {line1}
          <br />
          {line2}
        </p>
        <p className="text-[7px] tracking-[0.25em] text-emerald-300/70">
          CASPIFISH
        </p>
      </div>
    </div>
  );
}

export default async function TracePage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createSupabaseServer(cookies());

  const { data } = await supabase
    .from("catches")
    .select(
      "*, seller:sellers(company_name, region, eco_rating, license_status, license_number, verified_at), zone:fishing_zones(name)"
    )
    .eq("id", params.id)
    .maybeSingle<TraceCatch>();

  if (!data) notFound();

  const lang = getLang();
  const t = DICT[lang].trace;
  const licensed = data.seller?.license_status === "approved";
  const SourceIcon = SOURCE_ICONS[data.source_input] ?? Megaphone;
  const sourceLabel = t.sources[data.source_input] ?? t.sources.manual;
  const fishInfo = CASPIAN_FISH.find((f) => f.species === data.species);
  const passportNo = data.id.slice(0, 8).toUpperCase();

  return (
    <main className="relative min-h-screen overflow-hidden bg-sea-gradient px-4 py-8">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-caspian-400/15 blur-3xl animate-float-slow" />
        <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-coral-500/10 blur-3xl animate-float" />
      </div>

      <div className="relative z-10 mx-auto max-w-lg space-y-5">
        {/* Логотип + язык */}
        <div className="flex items-center justify-between animate-fade-in-up">
          <div className="flex items-center gap-3">
            <div className="glass flex h-11 w-11 items-center justify-center rounded-2xl">
              <Fish className="h-6 w-6 text-caspian-300" />
            </div>
            <div>
              <p className="font-display font-bold leading-tight tracking-tight">
                Caspi<span className="text-caspian-300">Fish</span>
              </p>
              <p className="text-[10px] uppercase tracking-[0.25em] text-white/40">
                {DICT[lang].common.region}
              </p>
            </div>
          </div>
          <LanguageSwitcher current={lang} />
        </div>

        {/* Паспорт партии */}
        <div
          className="glass relative overflow-hidden rounded-3xl animate-fade-in-up"
          style={{ animationDelay: "0.08s" }}
        >
          {/* Шапка документа */}
          <div className="border-b border-white/10 bg-white/5 px-6 py-4">
            <div className="flex items-baseline justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-caspian-300/80">
                {t.passport}
              </p>
              <p className="font-display text-sm font-bold text-white/70">
                № {passportNo}
              </p>
            </div>
            <div className="ornament-divider mt-3 opacity-30" />
          </div>

          {/* Фото со штампом */}
          <div className="relative">
            {licensed && (
              <VerifiedStamp line1={t.stampLine1} line2={t.stampLine2} />
            )}
            {data.photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={data.photo_url}
                alt={data.species}
                className="h-56 w-full object-cover"
              />
            ) : (
              <div className="flex h-44 items-center justify-center bg-gradient-to-br from-deep-700 via-deep-800 to-caspian-900">
                <span className="text-7xl">{fishInfo?.emoji ?? "🐟"}</span>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-deep-950/95 via-deep-950/50 to-transparent px-6 pb-4 pt-12">
              <h1 className="text-3xl font-extrabold">
                {data.species}{" "}
                <span className="text-xl">{fishInfo?.emoji ?? ""}</span>
              </h1>
              {fishInfo && (
                <p className="text-xs italic text-white/50">{fishInfo.latin}</p>
              )}
            </div>
          </div>

          {/* Ключевые данные */}
          <div className="grid grid-cols-3 divide-x divide-white/10 border-t border-white/10">
            <div className="px-3 py-4 text-center">
              <Scale className="mx-auto h-4 w-4 text-caspian-300" />
              <p className="mt-1.5 font-display text-lg font-bold">
                {data.weight_kg}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-white/40">
                {t.kgInBatch}
              </p>
            </div>
            <div className="px-3 py-4 text-center">
              <Banknote className="mx-auto h-4 w-4 text-caspian-300" />
              <p className="mt-1.5 font-display text-lg font-bold">
                {data.price_per_kg.toLocaleString("ru-RU")}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-white/40">
                {t.pricePerKg}
              </p>
            </div>
            <div className="px-3 py-4 text-center">
              <CalendarDays className="mx-auto h-4 w-4 text-caspian-300" />
              <p className="mt-1.5 font-display text-lg font-bold">
                {new Date(data.catch_date).toLocaleDateString(t.locale, {
                  day: "numeric",
                  month: "short",
                })}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-white/40">
                {t.catchDate}
              </p>
            </div>
          </div>

          {data.description && (
            <p className="border-t border-white/10 px-6 py-4 text-sm text-white/60">
              {data.description}
            </p>
          )}
        </div>

        {/* Если лицензия не подтверждена — предупреждение */}
        {!licensed && (
          <div
            className="glass flex items-center gap-3 rounded-2xl border border-yellow-400/30 bg-yellow-400/10 p-4 animate-fade-in-up"
            style={{ animationDelay: "0.14s" }}
          >
            <ShieldCheck className="h-7 w-7 shrink-0 text-yellow-300" />
            <p className="text-sm text-white/65">
              <span className="font-bold text-yellow-300">
                {t.notVerifiedTitle}
              </span>{" "}
              {t.notVerifiedText}
            </p>
          </div>
        )}

        {/* Путь партии */}
        <div
          className="glass-card p-6 animate-fade-in-up"
          style={{ animationDelay: "0.2s" }}
        >
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Waves className="h-5 w-5 text-caspian-300" />
            {t.journeyTitle}
          </h2>
          <ol className="mt-5 space-y-5">
            <TimelineStep
              icon={<Anchor className="h-4 w-4" />}
              title={`${t.caughtOn} ${new Date(data.catch_date).toLocaleDateString(t.locale)}`}
              detail={
                data.zone ? `${t.zone}: ${data.zone.name}` : t.defaultZone
              }
            />
            <TimelineStep
              icon={<SourceIcon className="h-4 w-4" />}
              title={t.registered}
              detail={`${new Date(data.created_at).toLocaleString(t.locale)} · ${sourceLabel} · ${t.quotaCounted}`}
            />
            <TimelineStep
              icon={<ShieldCheck className="h-4 w-4" />}
              title={licensed ? t.licenseOk : t.licensePending}
              detail={
                licensed
                  ? `№ ${data.seller?.license_number ?? "—"} · ${t.approvedByInspector}${
                      data.seller?.verified_at
                        ? " " +
                          new Date(data.seller.verified_at).toLocaleDateString(
                            t.locale
                          )
                        : ""
                    }`
                  : t.pendingDetail
              }
              done={licensed}
              last
            />
          </ol>
        </div>

        {/* Продавец */}
        <div
          className="glass-card p-6 animate-fade-in-up"
          style={{ animationDelay: "0.26s" }}
        >
          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-white/35">
            {t.seller}
          </p>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <p className="font-display font-bold">
                {data.seller?.company_name ?? t.defaultSeller}
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs text-white/45">
                <MapPin className="h-3 w-3" />
                {data.seller?.region ?? t.defaultRegion}
              </p>
            </div>
            <span
              className="flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-sm font-bold text-emerald-300"
              title="Эко-рейтинг продавца"
            >
              <Leaf className="h-4 w-4" />
              {data.seller?.eco_rating?.toFixed(1) ?? "5.0"}
              <Star className="h-3.5 w-3.5 fill-current" />
            </span>
          </div>
        </div>

        {/* Действия */}
        <div
          className="grid grid-cols-2 gap-3 animate-fade-in-up"
          style={{ animationDelay: "0.32s" }}
        >
          <Link
            href="/fish"
            className="btn-glass flex items-center justify-center gap-2 text-sm"
          >
            <BookOpen className="h-4 w-4 text-caspian-300" />
            {t.aboutSpecies}
          </Link>
          <Link
            href="/dashboard/buyer"
            className="btn-coral flex items-center justify-center gap-2 !px-4 text-sm"
          >
            <ShoppingBag className="h-4 w-4" />
            {t.toShowcase}
          </Link>
        </div>

        {/* Футер */}
        <div
          className="pb-4 text-center animate-fade-in-up"
          style={{ animationDelay: "0.38s" }}
        >
          <div className="ornament-divider mx-auto max-w-[200px] opacity-40" />
          <p className="mt-3 text-xs text-white/35">{t.footer}</p>
        </div>
      </div>
    </main>
  );
}

function TimelineStep({
  icon,
  title,
  detail,
  done = true,
  last = false,
}: {
  icon: React.ReactNode;
  title: string;
  detail: string;
  done?: boolean;
  last?: boolean;
}) {
  return (
    <li className="flex gap-3">
      <div className="flex flex-col items-center">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
            done
              ? "border-caspian-400/50 bg-caspian-400/15 text-caspian-300"
              : "border-yellow-400/40 bg-yellow-400/10 text-yellow-300"
          }`}
        >
          {done ? <CheckCircle2 className="h-4 w-4" /> : icon}
        </span>
        {!last && (
          <span className="mt-1 w-px flex-1 bg-gradient-to-b from-caspian-400/40 to-transparent" />
        )}
      </div>
      <div className="pb-1">
        <p className="font-semibold leading-8">{title}</p>
        <p className="text-xs text-white/45">{detail}</p>
      </div>
    </li>
  );
}
