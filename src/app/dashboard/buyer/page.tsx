import Link from "next/link";
import {
  SlidersHorizontal,
  ChefHat,
  MapPin,
  ShoppingCart,
  Fish,
  ArrowRight,
} from "lucide-react";
import { requireProfile } from "@/lib/auth";
import type { BuyerPreference, CatchWithSeller } from "@/types/db";
import CatchBrowser from "./CatchBrowser";
import DashboardHero, { HeroChip } from "@/components/DashboardHero";

export default async function BuyerDashboard() {
  const { supabase, profile } = await requireProfile("buyer");

  const [{ data: catchData }, { data: prefData }] = await Promise.all([
    supabase
      .from("catches")
      .select("*, seller:sellers(company_name, eco_rating, region, whatsapp_phone)")
      .eq("status", "available")
      .order("created_at", { ascending: false })
      .limit(60),
    supabase
      .from("buyer_preferences")
      .select("*")
      .eq("profile_id", profile.id)
      .maybeSingle<BuyerPreference>(),
  ]);

  const catches = (catchData as unknown as CatchWithSeller[]) ?? [];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <DashboardHero
        icon={ShoppingCart}
        accent="coral"
        title={`Свежий улов для вас, ${profile.full_name?.split(" ")[0] || "гость"} 🐟`}
        subtitle="Прямо с лодок Каспия — от проверенных продавцов с лицензией"
      >
        <HeroChip tone="caspian">
          🐠 На витрине: {catches.length}{" "}
          {catches.length === 1 ? "партия" : "партий"}
        </HeroChip>
        <Link href="/dashboard/buyer/preferences">
          <HeroChip tone={prefData ? "emerald" : "yellow"}>
            {prefData
              ? "✨ Умный фильтр настроен"
              : "⚙️ Настройте умный фильтр — и улов найдёт вас сам"}
          </HeroChip>
        </Link>
      </DashboardHero>

      {/* Быстрые действия */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/dashboard/buyer/preferences"
          className="glass-card flex items-center gap-4 p-5"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-caspian-400/15">
            <SlidersHorizontal className="h-5 w-5 text-caspian-300" />
          </div>
          <div>
            <p className="font-bold">Умный фильтр</p>
            <p className="text-xs text-white/45">
              {prefData ? "Настроен — изменить" : "Настроить уведомления"}
            </p>
          </div>
        </Link>
        <Link
          href="/dashboard/buyer/recipes"
          className="glass-card flex items-center gap-4 p-5"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-coral-500/15">
            <ChefHat className="h-5 w-5 text-coral-300" />
          </div>
          <div>
            <p className="font-bold">AI-рецепты</p>
            <p className="text-xs text-white/45">Что приготовить из улова</p>
          </div>
        </Link>
        <Link
          href="/dashboard/buyer/map"
          className="glass-card flex items-center gap-4 p-5"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-400/15">
            <MapPin className="h-5 w-5 text-emerald-300" />
          </div>
          <div>
            <p className="font-bold">Карта заведений</p>
            <p className="text-xs text-white/45">Рестораны и рынки Мангистау</p>
          </div>
        </Link>
        <Link
          href="/dashboard/buyer/orders"
          className="glass-card flex items-center gap-4 p-5"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-yellow-400/15">
            <ShoppingCart className="h-5 w-5 text-yellow-300" />
          </div>
          <div>
            <p className="font-bold">Мои заказы</p>
            <p className="text-xs text-white/45">Статусы и история</p>
          </div>
        </Link>
      </div>

      {/* Энциклопедия рыб */}
      <Link
        href="/fish"
        className="glass-card group flex items-center gap-4 border-caspian-400/20 p-5"
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-caspian-400/15">
          <Fish className="h-5 w-5 text-caspian-300" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-bold">Энциклопедия рыб Каспия 📖</p>
          <p className="truncate text-xs text-white/45">
            10 промысловых видов: фото, факты, сезоны лова и что из них приготовить
          </p>
        </div>
        <ArrowRight className="h-5 w-5 shrink-0 text-caspian-300 transition-transform group-hover:translate-x-1" />
      </Link>

      {/* Витрина с фильтрами */}
      <CatchBrowser catches={catches} preference={prefData as BuyerPreference | null} />
    </div>
  );
}
