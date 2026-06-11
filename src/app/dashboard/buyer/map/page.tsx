import Link from "next/link";
import { ArrowLeft, Star } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { LazyEstablishmentsMap } from "@/components/maps/LazyMaps";
import {
  ESTABLISHMENT_TYPE_LABELS as TYPE_LABELS,
  ESTABLISHMENT_TYPE_COLORS as TYPE_COLORS,
  directionsUrl,
} from "@/lib/constants";
import StreetViewButton from "@/components/StreetViewButton";
import type { Establishment } from "@/types/db";

export const metadata = {
  title: "Карта заведений — CaspiFish",
};

export default async function BuyerMapPage() {
  const { supabase } = await requireProfile("buyer");

  const { data } = await supabase
    .from("establishments")
    .select("*")
    .order("rating", { ascending: false });

  const establishments = (data as Establishment[]) ?? [];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <Link
        href="/dashboard/buyer"
        className="flex w-fit items-center gap-2 text-sm text-white/50 transition hover:text-white/80"
      >
        <ArrowLeft className="h-4 w-4" />
        К витрине
      </Link>

      <div>
        <h1 className="text-3xl font-bold">Карта заведений 📍</h1>
        <p className="mt-1 text-white/50">
          Рестораны, кафе и рынки Мангистау, где можно попробовать и купить
          свежую рыбу Каспия
        </p>
      </div>

      {/* Карта — обёртка без hover-transform (transform ломает Leaflet) */}
      <div className="glass overflow-hidden rounded-3xl p-2">
        <div className="h-[28rem]">
          <LazyEstablishmentsMap establishments={establishments} />
        </div>
      </div>

      {/* Легенда типов */}
      <div className="glass flex flex-wrap items-center gap-4 rounded-2xl px-5 py-3 text-xs text-white/60">
        {(Object.keys(TYPE_LABELS) as (keyof typeof TYPE_LABELS)[]).map(
          (type) => (
            <span key={type} className="flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: TYPE_COLORS[type] }}
              />
              {TYPE_LABELS[type]}
            </span>
          )
        )}
      </div>

      {/* Список */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {establishments.map((est) => (
          <div key={est.id} className="glass-card p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-bold">{est.name}</p>
                <span
                  className="mt-1 inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider"
                  style={{
                    color: TYPE_COLORS[est.type],
                    borderColor: `${TYPE_COLORS[est.type]}55`,
                    backgroundColor: `${TYPE_COLORS[est.type]}1a`,
                  }}
                >
                  {TYPE_LABELS[est.type]}
                </span>
              </div>
              {est.rating != null && (
                <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-yellow-300">
                  <Star className="h-4 w-4 fill-current" />
                  {est.rating.toFixed(1)}
                </span>
              )}
            </div>
            {est.description && (
              <p className="mt-2 text-sm text-white/55">{est.description}</p>
            )}
            <div className="mt-3 space-y-1 border-t border-white/10 pt-3 text-xs text-white/45">
              {est.address && <p>📍 {est.address}</p>}
              {est.phone && <p>📞 {est.phone}</p>}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <StreetViewButton
                lat={est.latitude}
                lng={est.longitude}
                name={est.name}
              />
              <a
                href={directionsUrl(est.latitude, est.longitude)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-coral-400/30 bg-coral-500/10 px-3 py-2 text-xs font-semibold text-coral-300 transition hover:bg-coral-500/20"
              >
                🧭 Маршрут
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
