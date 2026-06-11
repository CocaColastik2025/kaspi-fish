"use client";

import { useEffect, useMemo } from "react";
import L from "leaflet";
import {
  MapContainer,
  TileLayer,
  Circle,
  Polygon,
  Popup,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { FishingZone } from "@/types/db";

/* ============================================================
 * ML-карта вероятности улова: гексагональная "тепловая" сетка,
 * покрывающая акваторию казахстанского сектора Каспия.
 * Значения — синтетика для демо: гауссовы пятна вокруг зон из БД
 * + плавный шум, чтобы поле выглядело органично.
 * ============================================================ */

/** Контур акватории (по часовой): берег сверху/справа, открытое море слева. */
const SEA_POLYGON: [number, number][] = [
  [46.9, 49.7], // север, у границы с РФ
  [46.6, 51.5], // устье Урала
  [46.3, 52.6],
  [45.7, 53.3], // залив Мёртвый Култук
  [45.2, 53.2],
  [45.35, 51.0], // северный берег п-ова Бузачи
  [45.0, 50.7], // западный край Бузачи
  [44.55, 50.22], // мыс Тюб-Караган (Форт-Шевченко)
  [43.65, 51.15], // Актау
  [43.1, 51.6], // Курык
  [42.8, 52.4],
  [42.4, 52.7], // Кендерли
  [41.8, 52.85],
  [41.6, 52.5], // юг, у границы с Туркменистаном
  [41.6, 51.0],
  [42.5, 50.3],
  [43.5, 49.9],
  [44.5, 49.5],
  [45.5, 49.4],
  [46.4, 49.4],
];

const COS_LAT = Math.cos((44 * Math.PI) / 180); // поправка долготы на широте Каспия
const HEX_R = 0.065; // "радиус" гекса в градусах широты (~7 км)

/**
 * Демо-зоны для насыщенной картинки: банки, свалы и плёсы по всей акватории.
 * Числа синтетические — добавляются к реальным зонам из БД.
 */
function demoZone(
  n: number,
  name: string,
  lat: number,
  lng: number,
  r: number,
  p: number,
  species: string[],
  temp: number,
  season: number
): FishingZone {
  return {
    id: `demo-${n}`,
    name,
    description: "Прогнозная зона ML-модели CaspiFish",
    center_lat: lat,
    center_lng: lng,
    radius_km: r,
    catch_probability: p,
    top_species: species,
    water_temp_c: temp,
    season_factor: season,
    updated_at: "",
  };
}

const DEMO_ZONES: FishingZone[] = [
  demoZone(1, "Северные раскаты", 46.68, 50.95, 16, 0.89, ["судак", "вобла", "лещ"], 12.4, 1.25),
  demoZone(2, "Уральская бороздина", 46.15, 51.55, 14, 0.91, ["судак", "сазан"], 12.9, 1.3),
  demoZone(3, "Банка Жемчужная", 46.45, 50.15, 12, 0.72, ["вобла", "лещ"], 12.1, 1.1),
  demoZone(4, "Гурьевская бороздина", 46.3, 52.1, 13, 0.84, ["лещ", "судак"], 13.0, 1.2),
  demoZone(5, "Прорва", 45.95, 52.55, 11, 0.66, ["сазан", "карась"], 13.4, 1.0),
  demoZone(6, "Банка Средняя", 45.8, 51.2, 15, 0.75, ["вобла", "килька"], 13.1, 1.05),
  demoZone(7, "Северо-западная банка", 45.65, 49.95, 13, 0.68, ["килька", "кефаль"], 13.3, 0.95),
  demoZone(8, "Залив Кайдак", 45.55, 52.85, 10, 0.58, ["карась", "сазан"], 14.2, 0.9),
  demoZone(9, "Банка Кулалинская", 45.35, 50.25, 14, 0.8, ["судак", "жерех"], 13.6, 1.15),
  demoZone(10, "Тюленьи острова", 44.92, 49.95, 15, 0.86, ["кефаль", "килька"], 13.9, 1.2),
  demoZone(11, "Мангышлакский порог", 45.08, 50.95, 12, 0.62, ["килька"], 13.8, 0.92),
  demoZone(12, "Тюб-Караганская банка", 44.42, 50.05, 12, 0.82, ["судак", "кефаль"], 14.3, 1.18),
  demoZone(13, "Свал глубин", 44.15, 49.75, 16, 0.57, ["килька"], 14.0, 0.88),
  demoZone(14, "Сарташская гряда", 44.05, 50.55, 11, 0.76, ["сазан", "лещ"], 14.6, 1.08),
  demoZone(15, "Западный свал", 43.7, 50.25, 14, 0.59, ["килька", "кефаль"], 14.8, 0.9),
  demoZone(16, "Актауский свал", 43.38, 50.85, 12, 0.7, ["кефаль", "вобла"], 15.3, 1.0),
  demoZone(17, "Глубинная гряда", 43.0, 50.45, 15, 0.53, ["килька"], 15.1, 0.85),
  demoZone(18, "Песчаный плёс", 42.92, 51.95, 12, 0.73, ["вобла", "лещ"], 15.9, 1.1),
  demoZone(19, "Южная банка", 42.5, 51.35, 13, 0.64, ["кефаль"], 16.4, 0.95),
  demoZone(20, "Кендерлинский свал", 42.18, 52.35, 13, 0.87, ["кефаль", "килька"], 17.0, 1.22),
  demoZone(21, "Приграничные воды", 41.88, 52.05, 12, 0.49, ["килька"], 17.3, 0.8),
  demoZone(22, "Срединный плёс", 43.55, 51.0, 10, 0.67, ["вобла", "жерех"], 15.0, 1.02),
];

function pointInPolygon(lat: number, lng: number, poly: [number, number][]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i];
    const [yj, xj] = poly[j];
    if (
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** Синтетическое поле вероятности: пятна вокруг зон + волновой шум. */
function fieldValue(lat: number, lng: number, zones: FishingZone[]): number {
  let hot = 0;
  for (const z of zones) {
    const dKm2 =
      ((lat - z.center_lat) * 111) ** 2 +
      ((lng - z.center_lng) * 111 * COS_LAT) ** 2;
    const sigma = Math.max(z.radius_km * 2.2, 18);
    const w = z.catch_probability * Math.exp(-dKm2 / (2 * sigma * sigma));
    if (w > hot) hot = w;
  }
  const noise =
    0.12 * Math.sin(lat * 9.7 + lng * 3.3) +
    0.09 * Math.cos(lat * 5.1 - lng * 7.9) +
    0.06 * Math.sin(lng * 12.7 + lat * 2.1);
  return Math.min(0.99, Math.max(0.12, 0.27 + hot * 0.8 + noise));
}

/** Плавный градиент: глубокий синий → бирюза → янтарь → коралл. */
const GRADIENT: [number, string][] = [
  [0.0, "#0d2f5c"],
  [0.35, "#1a5599"],
  [0.55, "#16b3a6"],
  [0.7, "#34cfc0"],
  [0.82, "#fbbf24"],
  [1.0, "#ff6a42"],
];

function hexToRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

export function valueColor(v: number): string {
  for (let i = 1; i < GRADIENT.length; i++) {
    const [t1, c1] = GRADIENT[i - 1];
    const [t2, c2] = GRADIENT[i];
    if (v <= t2) {
      const t = (v - t1) / (t2 - t1);
      const [r1, g1, b1] = hexToRgb(c1);
      const [r2, g2, b2] = hexToRgb(c2);
      const r = Math.round(r1 + (r2 - r1) * t);
      const g = Math.round(g1 + (g2 - g1) * t);
      const b = Math.round(b1 + (b2 - b1) * t);
      return `rgb(${r},${g},${b})`;
    }
  }
  return GRADIENT[GRADIENT.length - 1][1];
}

interface HexCell {
  vertices: [number, number][];
  color: string;
}

/** Гексагональная сетка, обрезанная по контуру акватории. */
function buildHexGrid(zones: FishingZone[]): HexCell[] {
  const cells: HexCell[] = [];
  const rowStep = HEX_R * 1.5;
  const colStep = (HEX_R * Math.sqrt(3)) / COS_LAT;

  let row = 0;
  for (let lat = 41.55; lat <= 47.05; lat += rowStep, row++) {
    const offset = row % 2 === 1 ? colStep / 2 : 0;
    for (let lng = 49.3 + offset; lng <= 53.7; lng += colStep) {
      if (!pointInPolygon(lat, lng, SEA_POLYGON)) continue;

      const v = fieldValue(lat, lng, zones);
      const vertices: [number, number][] = [];
      for (let k = 0; k < 6; k++) {
        const angle = (Math.PI / 180) * (60 * k + 30); // pointy-top
        vertices.push([
          lat + HEX_R * Math.sin(angle),
          lng + (HEX_R * Math.cos(angle)) / COS_LAT,
        ]);
      }
      cells.push({ vertices, color: valueColor(v) });
    }
  }
  return cells;
}

function FitSea() {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => {
      map.invalidateSize();
      map.fitBounds(L.latLngBounds(SEA_POLYGON), {
        padding: [20, 20],
        animate: false,
      });
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

export default function ZonesMap({ zones }: { zones: FishingZone[] }) {
  // Реальные зоны из БД + демо-зоны для плотной, эффектной картинки
  const allZones = useMemo(() => [...zones, ...DEMO_ZONES], [zones]);
  const cells = useMemo(() => buildHexGrid(allZones), [allZones]);

  return (
    <MapContainer
      center={[44.4, 51.2]}
      zoom={6}
      scrollWheelZoom
      preferCanvas
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      />
      <FitSea />

      {/* Тепловое поле моря */}
      {cells.map((cell, i) => (
        <Polygon
          key={i}
          positions={cell.vertices}
          pathOptions={{
            stroke: false,
            fillColor: cell.color,
            fillOpacity: 0.62,
            interactive: false,
          }}
        />
      ))}

      {/* Внешнее свечение зон */}
      {allZones.map((zone) => (
        <Circle
          key={`glow-${zone.id}`}
          center={[zone.center_lat, zone.center_lng]}
          radius={zone.radius_km * 1350}
          pathOptions={{
            stroke: false,
            fillColor: valueColor(zone.catch_probability),
            fillOpacity: 0.1,
            interactive: false,
          }}
        />
      ))}

      {/* Яркое ядро зоны */}
      {allZones.map((zone) => (
        <Circle
          key={`core-${zone.id}`}
          center={[zone.center_lat, zone.center_lng]}
          radius={2500}
          pathOptions={{
            color: "#ffffff",
            weight: 1.5,
            fillColor: valueColor(zone.catch_probability),
            fillOpacity: 0.95,
            interactive: false,
          }}
        />
      ))}

      {/* Зоны лова — цветные пунктирные кольца с деталями */}
      {allZones.map((zone) => (
        <Circle
          key={zone.id}
          center={[zone.center_lat, zone.center_lng]}
          radius={zone.radius_km * 1000}
          pathOptions={{
            color: valueColor(zone.catch_probability),
            weight: 2.2,
            dashArray: "7 7",
            fillColor: valueColor(zone.catch_probability),
            fillOpacity: 0.07,
          }}
        >
          <Popup>
            <div className="min-w-[200px]">
              <p className="text-base font-bold">{zone.name}</p>
              <p className="mt-1 text-sm opacity-70">{zone.description}</p>
              <p className="mt-2 text-sm">
                Вероятность улова:{" "}
                <b style={{ color: valueColor(zone.catch_probability) }}>
                  {(zone.catch_probability * 100).toFixed(0)}%
                </b>
              </p>
              <p className="text-sm">
                Сезонный фактор: ×{zone.season_factor.toFixed(2)}
              </p>
              {zone.water_temp_c != null && (
                <p className="text-sm">Вода: {zone.water_temp_c}°C</p>
              )}
              {zone.top_species.length > 0 && (
                <p className="mt-1 text-sm">
                  Клюёт: {zone.top_species.join(", ")}
                </p>
              )}
            </div>
          </Popup>
        </Circle>
      ))}
    </MapContainer>
  );
}
