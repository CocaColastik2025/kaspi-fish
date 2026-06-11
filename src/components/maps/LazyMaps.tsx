"use client";

import dynamic from "next/dynamic";

/**
 * Leaflet работает только в браузере (window) — грузим карты без SSR.
 */

function MapSkeleton() {
  return (
    <div className="glass flex h-full w-full animate-pulse items-center justify-center rounded-3xl">
      <p className="text-sm text-white/40">Загружаем карту Каспия...</p>
    </div>
  );
}

export const LazyZonesMap = dynamic(() => import("./ZonesMap"), {
  ssr: false,
  loading: MapSkeleton,
});

export const LazyEstablishmentsMap = dynamic(
  () => import("./EstablishmentsMap"),
  {
    ssr: false,
    loading: MapSkeleton,
  }
);
