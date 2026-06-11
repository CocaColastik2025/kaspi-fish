import Link from "next/link";
import { ArrowLeft, Waves, Thermometer, TrendingUp } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { LazyZonesMap } from "@/components/maps/LazyMaps";
import type { FishingZone } from "@/types/db";

export const metadata = {
  title: "Карта клёва — CaspiFish",
};

/** Цвет бейджа по вероятности (дублирует логику карты для списка). */
function probColor(p: number): string {
  if (p >= 0.85) return "text-coral-300";
  if (p >= 0.75) return "text-yellow-300";
  if (p >= 0.6) return "text-caspian-300";
  return "text-deep-200";
}

function barColor(p: number): string {
  if (p >= 0.85) return "bg-coral-400";
  if (p >= 0.75) return "bg-yellow-400";
  if (p >= 0.6) return "bg-caspian-400";
  return "bg-deep-300";
}

export default async function ZonesPage() {
  const { supabase } = await requireProfile("fisherman");

  const { data } = await supabase
    .from("fishing_zones")
    .select("*")
    .order("catch_probability", { ascending: false });

  const zones = (data as FishingZone[]) ?? [];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <Link
        href="/dashboard/fisherman"
        className="flex w-fit items-center gap-2 text-sm text-white/50 transition hover:text-white/80"
      >
        <ArrowLeft className="h-4 w-4" />
        К дашборду
      </Link>

      <div>
        <h1 className="text-3xl font-bold">Карта клёва 🎯</h1>
        <p className="mt-1 text-white/50">
          ML-прогноз вероятности улова по зонам казахстанского сектора Каспия —
          с учётом сезона и температуры воды
        </p>
      </div>

      {/* Карта — обёртка без hover-transform (transform ломает Leaflet) */}
      <div className="glass overflow-hidden rounded-3xl p-2">
        <div className="h-[28rem]">
          <LazyZonesMap zones={zones} />
        </div>
      </div>

      {/* Легенда — непрерывный градиент теплового поля */}
      <div className="glass rounded-2xl px-5 py-4">
        <div className="flex items-center justify-between text-xs text-white/50">
          <span className="font-semibold text-white/40">
            Вероятность улова
          </span>
          <span className="text-white/35">
            пунктирные кольца — официальные зоны лова
          </span>
        </div>
        <div
          className="mt-2 h-3 rounded-full"
          style={{
            background:
              "linear-gradient(90deg, #0d2f5c 0%, #1a5599 35%, #16b3a6 55%, #34cfc0 70%, #fbbf24 82%, #ff6a42 100%)",
          }}
        />
        <div className="mt-1.5 flex justify-between text-[11px] text-white/40">
          <span>низкая</span>
          <span>средняя</span>
          <span>высокая</span>
          <span>очень высокая</span>
        </div>
      </div>

      {/* Рейтинг зон */}
      <section className="glass-card p-6">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-caspian-300" />
          <h2 className="text-lg font-bold">Лучшие зоны сегодня</h2>
        </div>

        <ul className="mt-4 space-y-4">
          {zones.map((zone, i) => (
            <li key={zone.id} className="flex items-center gap-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-bold text-white/60">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="truncate font-semibold">{zone.name}</p>
                  <p className={`shrink-0 text-sm font-bold ${probColor(zone.catch_probability)}`}>
                    {(zone.catch_probability * 100).toFixed(0)}%
                  </p>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full ${barColor(zone.catch_probability)}`}
                    style={{ width: `${zone.catch_probability * 100}%` }}
                  />
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/40">
                  {zone.top_species.length > 0 && (
                    <span className="flex items-center gap-1">
                      <Waves className="h-3 w-3" />
                      {zone.top_species.join(", ")}
                    </span>
                  )}
                  {zone.water_temp_c != null && (
                    <span className="flex items-center gap-1">
                      <Thermometer className="h-3 w-3" />
                      {zone.water_temp_c}°C
                    </span>
                  )}
                  <span>сезон ×{zone.season_factor.toFixed(2)}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
