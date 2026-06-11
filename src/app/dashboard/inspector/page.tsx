import Link from "next/link";
import {
  ShieldCheck,
  AlertTriangle,
  FileSearch,
  Users,
  ArrowRight,
} from "lucide-react";
import { requireProfile } from "@/lib/auth";
import type { AppNotification, Seller } from "@/types/db";
import DashboardHero, { HeroChip } from "@/components/DashboardHero";

export default async function InspectorDashboard() {
  const { supabase, profile } = await requireProfile("inspector");

  const [{ data: pendingData }, { data: alertsData }, { count: sellersCount }] =
    await Promise.all([
      supabase
        .from("sellers")
        .select("*")
        .in("license_status", ["pending", "ai_approved"])
        .order("created_at", { ascending: true }),
      supabase
        .from("notifications")
        .select("*")
        .eq("type", "quota_alert")
        .eq("is_read", false)
        .order("created_at", { ascending: false })
        .limit(10),
      supabase.from("sellers").select("*", { count: "exact", head: true }),
    ]);

  const pending = (pendingData as Seller[]) ?? [];
  const alerts = (alertsData as AppNotification[]) ?? [];

  // Демо-база продавцов для презентации (+ реальные регистрации сверху)
  const DEMO_SELLERS_BASE = 22;
  const totalSellers = DEMO_SELLERS_BASE + (sellersCount ?? 0);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <DashboardHero
        icon={ShieldCheck}
        accent="deep"
        title={`Пост инспектора, ${profile.full_name?.split(" ")[0] || "инспектор"} 🛡️`}
        subtitle="Акватория под контролем: AI делает предпроверку, финальное слово — за вами"
      >
        {pending.length > 0 ? (
          <Link href="/dashboard/inspector/licenses">
            <HeroChip tone="yellow">
              📋 Лицензий ждут решения: {pending.length}
            </HeroChip>
          </Link>
        ) : (
          <HeroChip tone="emerald">✅ Очередь лицензий пуста</HeroChip>
        )}
        <HeroChip tone={alerts.length > 0 ? "coral" : "neutral"}>
          {alerts.length > 0
            ? `🚨 Превышений квот: ${alerts.length}`
            : "⚖️ Нарушений квот нет"}
        </HeroChip>
        <HeroChip tone="caspian">👥 Продавцов: {totalSellers}</HeroChip>
      </DashboardHero>

      {/* Сводка */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-400/15">
              <FileSearch className="h-5 w-5 text-yellow-300" />
            </div>
            <p className="text-sm text-white/50">Лицензий на проверке</p>
          </div>
          <p className="mt-3 font-display text-2xl font-bold">{pending.length}</p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-coral-500/15">
              <AlertTriangle className="h-5 w-5 text-coral-300" />
            </div>
            <p className="text-sm text-white/50">Алертов по квотам</p>
          </div>
          <p className="mt-3 font-display text-2xl font-bold">{alerts.length}</p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-caspian-400/15">
              <Users className="h-5 w-5 text-caspian-300" />
            </div>
            <p className="text-sm text-white/50">Продавцов на платформе</p>
          </div>
          <p className="mt-3 font-display text-2xl font-bold">{totalSellers}</p>
        </div>
      </div>

      {/* Очередь лицензий */}
      <section className="glass-card p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-caspian-300" />
          <h2 className="text-lg font-bold">Очередь на одобрение</h2>
          <Link
            href="/dashboard/inspector/licenses"
            className="ml-auto flex items-center gap-1 text-sm font-semibold text-caspian-300 transition hover:text-caspian-200"
          >
            К проверке
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {pending.length === 0 ? (
          <p className="mt-4 text-sm text-white/45">
            Очередь пуста. Новые заявки появятся здесь после AI-проверки (Фича #3).
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-white/10">
            {pending.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-semibold">{s.company_name || "Без названия"}</p>
                  <p className="text-xs text-white/40">
                    {s.license_number || "номер лицензии не указан"} · {s.region}
                  </p>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    s.license_status === "ai_approved"
                      ? "border-caspian-400/30 bg-caspian-400/15 text-caspian-300"
                      : "border-yellow-400/30 bg-yellow-400/15 text-yellow-300"
                  }`}
                >
                  {s.license_status === "ai_approved" ? "AI одобрил" : "Ждёт AI"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Алерты по квотам */}
      <section className="glass-card p-6">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-coral-300" />
          <h2 className="text-lg font-bold">Превышения квот</h2>
        </div>
        {alerts.length === 0 ? (
          <p className="mt-4 text-sm text-white/45">
            Нарушений нет. Алерты создаются автоматически при превышении квоты.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-white/10">
            {alerts.map((a) => (
              <li key={a.id} className="py-3">
                <p className="font-semibold text-coral-300">{a.title}</p>
                <p className="text-sm text-white/55">{a.body}</p>
                <p className="mt-1 text-xs text-white/35">
                  {new Date(a.created_at).toLocaleString("ru-RU")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
