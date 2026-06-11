import Link from "next/link";
import {
  FileCheck2,
  Scale,
  Fish,
  Leaf,
  Plus,
  Mic,
  AlertTriangle,
  ArrowRight,
  Map,
  QrCode,
  ShoppingCart,
} from "lucide-react";
import { requireProfile, ensureSeller } from "@/lib/auth";
import type { Catch } from "@/types/db";
import DashboardHero, { HeroChip } from "@/components/DashboardHero";

const LICENSE_BADGES: Record<
  string,
  { label: string; className: string }
> = {
  pending: { label: "На проверке", className: "bg-yellow-400/15 text-yellow-300 border-yellow-400/30" },
  ai_approved: { label: "AI одобрил — ждёт инспектора", className: "bg-caspian-400/15 text-caspian-300 border-caspian-400/30" },
  approved: { label: "Лицензия подтверждена", className: "bg-emerald-400/15 text-emerald-300 border-emerald-400/30" },
  rejected: { label: "Отклонена", className: "bg-coral-500/15 text-coral-300 border-coral-500/30" },
};

export default async function FishermanDashboard() {
  const { supabase, profile } = await requireProfile("fisherman");
  const seller = await ensureSeller(profile);

  let recentCatches: Catch[] = [];
  let pendingOrders = 0;
  if (seller) {
    const [{ data }, { count }] = await Promise.all([
      supabase
        .from("catches")
        .select("*")
        .eq("seller_id", seller.id)
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("seller_id", seller.id)
        .eq("status", "pending"),
    ]);
    recentCatches = (data as Catch[]) ?? [];
    pendingOrders = count ?? 0;
  }

  // Живая подсказка для баннера: где сегодня лучший клёв
  const { data: topZone } = await supabase
    .from("fishing_zones")
    .select("name, catch_probability")
    .order("catch_probability", { ascending: false })
    .limit(1)
    .maybeSingle<{ name: string; catch_probability: number }>();

  const quotaTotal = seller?.quota_total_kg ?? 0;
  const quotaUsed = seller?.quota_used_kg ?? 0;
  const quotaPct = quotaTotal > 0 ? Math.min(100, (quotaUsed / quotaTotal) * 100) : 0;
  const quotaExceeded = quotaUsed > quotaTotal;
  const badge = LICENSE_BADGES[seller?.license_status ?? "pending"];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <DashboardHero
        icon={Fish}
        accent="caspian"
        title={`Привет, ${profile.full_name?.split(" ")[0] || "рыбак"}! 🎣`}
        subtitle="Ваш улов ждут покупатели Каспия — публикуйте, остальное сделаем мы"
      >
        {topZone && (
          <Link href="/dashboard/fisherman/zones">
            <HeroChip tone="caspian">
              🎯 Лучший клёв сегодня: {topZone.name} ·{" "}
              {(topZone.catch_probability * 100).toFixed(0)}%
            </HeroChip>
          </Link>
        )}
        {pendingOrders > 0 && (
          <Link href="/dashboard/fisherman/orders">
            <HeroChip tone="coral">
              🛒 Заказов ждут решения: {pendingOrders}
            </HeroChip>
          </Link>
        )}
        <HeroChip tone={quotaExceeded ? "yellow" : "neutral"}>
          ⚖️ Квота: {quotaUsed} / {quotaTotal} кг
        </HeroChip>
      </DashboardHero>

      {/* Статус-карточки */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/dashboard/fisherman/license" className="glass-card block p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-caspian-400/15">
              <FileCheck2 className="h-5 w-5 text-caspian-300" />
            </div>
            <p className="text-sm text-white/50">Лицензия</p>
            <ArrowRight className="ml-auto h-4 w-4 text-white/30" />
          </div>
          <span className={`mt-3 inline-block rounded-full border px-3 py-1 text-xs font-semibold ${badge.className}`}>
            {badge.label}
          </span>
        </Link>

        <div className="glass-card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-caspian-400/15">
              <Scale className="h-5 w-5 text-caspian-300" />
            </div>
            <p className="text-sm text-white/50">Квота</p>
          </div>
          <p className="mt-3 font-display text-lg font-bold">
            {quotaUsed} <span className="font-sans text-sm font-normal text-white/40">/ {quotaTotal} кг</span>
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full ${quotaExceeded ? "bg-coral-500" : "bg-caspian-400"}`}
              style={{ width: `${quotaPct}%` }}
            />
          </div>
          {quotaExceeded && (
            <p className="mt-2 flex items-center gap-1 text-xs text-coral-300">
              <AlertTriangle className="h-3 w-3" /> Квота превышена!
            </p>
          )}
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-caspian-400/15">
              <Fish className="h-5 w-5 text-caspian-300" />
            </div>
            <p className="text-sm text-white/50">Партий улова</p>
          </div>
          <p className="mt-3 font-display text-2xl font-bold">{recentCatches.length}</p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/15">
              <Leaf className="h-5 w-5 text-emerald-300" />
            </div>
            <p className="text-sm text-white/50">Эко-рейтинг</p>
          </div>
          <p className="mt-3 font-display text-2xl font-bold">
            {seller?.eco_rating?.toFixed(1) ?? "5.0"}{" "}
            <span className="font-sans text-sm font-normal text-white/40">/ 5.0</span>
          </p>
        </div>
      </div>

      {/* Действия */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/dashboard/fisherman/catch/new"
          className="glass-card flex items-center gap-4 p-6"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-coral-gradient">
            <Plus className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className="font-bold">Добавить улов</p>
            <p className="text-sm text-white/45">
              Форма с авто-уведомлением покупателей
            </p>
          </div>
        </Link>
        <Link
          href="/dashboard/fisherman/catch/new"
          className="glass-card flex items-center gap-4 p-6"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-caspian-400/20">
            <Mic className="h-6 w-6 text-caspian-300" />
          </div>
          <div>
            <p className="font-bold">Голосовой ввод улова</p>
            <p className="text-sm text-white/45">
              Продиктуйте — AI заполнит форму
            </p>
          </div>
        </Link>
        <Link
          href="/dashboard/fisherman/zones"
          className="glass-card flex items-center gap-4 p-6"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400/15">
            <Map className="h-6 w-6 text-emerald-300" />
          </div>
          <div>
            <p className="font-bold">Карта клёва</p>
            <p className="text-sm text-white/45">
              ML-прогноз по зонам Каспия
            </p>
          </div>
        </Link>
        <Link
          href="/dashboard/fisherman/orders"
          className="glass-card relative flex items-center gap-4 p-6"
        >
          {pendingOrders > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-coral-500 px-1.5 text-xs font-bold text-white shadow-glow-coral">
              {pendingOrders}
            </span>
          )}
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-yellow-400/15">
            <ShoppingCart className="h-6 w-6 text-yellow-300" />
          </div>
          <div>
            <p className="font-bold">Заказы</p>
            <p className="text-sm text-white/45">
              {pendingOrders > 0
                ? `Ждут решения: ${pendingOrders}`
                : "Входящие от покупателей"}
            </p>
          </div>
        </Link>
      </div>

      {/* Последние партии */}
      <section className="glass-card p-6">
        <h2 className="text-lg font-bold">Последние партии</h2>
        {recentCatches.length === 0 ? (
          <p className="mt-4 text-sm text-white/45">
            Пока пусто. Добавьте первый улов — и покупатели получат уведомление автоматически.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-white/10">
            {recentCatches.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/dashboard/fisherman/catch/${c.id}`}
                  className="-mx-2 flex items-center justify-between gap-3 rounded-xl px-2 py-3 transition hover:bg-white/5"
                >
                  <div>
                    <p className="font-semibold">{c.species}</p>
                    <p className="text-xs text-white/40">{c.catch_date}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-semibold">{c.weight_kg} кг</p>
                      <p className="text-xs text-white/40">{c.price_per_kg} ₸/кг</p>
                    </div>
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-caspian-400/15 text-caspian-300"
                      title="QR-паспорт партии"
                    >
                      <QrCode className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
