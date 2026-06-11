"use client";

import { useEffect } from "react";
import L from "leaflet";
import {
  MapContainer,
  TileLayer,
  Marker,
  Circle,
  Popup,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import {
  ESTABLISHMENT_TYPE_LABELS as TYPE_LABELS,
  ESTABLISHMENT_TYPE_COLORS as TYPE_COLORS,
  directionsUrl,
} from "@/lib/constants";
import StreetViewButton from "@/components/StreetViewButton";
import type { Establishment } from "@/types/db";

const TYPE_EMOJI: Record<Establishment["type"], string> = {
  restaurant: "🍽️",
  cafe: "☕",
  shop: "🏪",
  market: "🛒",
};

function makeIcon(type: Establishment["type"]) {
  const color = TYPE_COLORS[type];
  return L.divIcon({
    className: "",
    html: `<div class="est-marker" style="border-color:${color}; box-shadow:0 0 16px ${color}99, 0 4px 14px rgba(4,14,31,.6)">${TYPE_EMOJI[type]}</div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 36],
    popupAnchor: [0, -32],
  });
}

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    // Без анимации и после первого кадра — иначе Leaflet падает
    // с "_leaflet_pos", если контейнер ещё двигается/меняет размер
    const t = setTimeout(() => {
      map.invalidateSize();
      map.fitBounds(L.latLngBounds(points), {
        padding: [40, 40],
        animate: false,
      });
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

export default function EstablishmentsMap({
  establishments,
}: {
  establishments: Establishment[];
}) {
  const points = establishments.map(
    (e) => [e.latitude, e.longitude] as [number, number]
  );

  return (
    <MapContainer
      center={[43.65, 51.16]}
      zoom={11}
      scrollWheelZoom
      className="h-full w-full"
      style={{ background: "#a5cbe0" }} // цвет воды, пока тайлы грузятся
    >
      {/* Voyager — светлый стиль в духе Google Maps: бежевая суша, синяя вода */}
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
      />
      <FitBounds points={points} />

      {/* Цветное свечение вокруг заведений */}
      {establishments.map((est) => (
        <Circle
          key={`halo-${est.id}`}
          center={[est.latitude, est.longitude]}
          radius={900}
          pathOptions={{
            color: TYPE_COLORS[est.type],
            weight: 1,
            opacity: 0.4,
            dashArray: "4 6",
            fillColor: TYPE_COLORS[est.type],
            fillOpacity: 0.14,
            interactive: false,
          }}
        />
      ))}

      {establishments.map((est) => (
        <Marker
          key={est.id}
          position={[est.latitude, est.longitude]}
          icon={makeIcon(est.type)}
        >
          <Popup>
            <div className="min-w-[200px]">
              <p className="text-base font-bold">{est.name}</p>
              <p
                className="text-sm font-semibold"
                style={{ color: TYPE_COLORS[est.type] }}
              >
                {TYPE_LABELS[est.type]}
                {est.rating != null && ` · ★ ${est.rating.toFixed(1)}`}
              </p>
              {est.description && (
                <p className="mt-1 text-sm">{est.description}</p>
              )}
              {est.address && (
                <p className="mt-2 text-sm opacity-70">📍 {est.address}</p>
              )}
              {est.phone && <p className="text-sm opacity-70">📞 {est.phone}</p>}

              <div className="mt-3 flex gap-2">
                <StreetViewButton
                  lat={est.latitude}
                  lng={est.longitude}
                  name={est.name}
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-caspian-400/40 bg-caspian-400/15 px-2 py-1.5 text-xs font-semibold text-caspian-300 transition hover:bg-caspian-400/25"
                />
                <a
                  href={directionsUrl(est.latitude, est.longitude)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold"
                  style={{
                    background: "rgba(255,106,66,0.18)",
                    color: "#ff9d78",
                    border: "1px solid rgba(255,106,66,0.35)",
                  }}
                >
                  🧭 Маршрут
                </a>
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
