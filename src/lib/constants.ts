/** Промысловые виды рыб казахстанского сектора Каспия. */
export const CASPIAN_SPECIES = [
  "Судак",
  "Сазан",
  "Лещ",
  "Вобла",
  "Кефаль",
  "Килька",
  "Жерех",
  "Сом",
  "Карась",
  "Щука",
] as const;

export type CaspianSpecies = (typeof CASPIAN_SPECIES)[number];

/** Метки типов заведений (используются и на карте, и в серверных списках). */
export const ESTABLISHMENT_TYPE_LABELS = {
  restaurant: "Ресторан",
  cafe: "Кафе",
  shop: "Магазин",
  market: "Рынок",
} as const;

/** Фирменные цвета типов заведений (карта + бейджи). */
export const ESTABLISHMENT_TYPE_COLORS = {
  restaurant: "#ff6a42", // коралл
  cafe: "#fbbf24", // янтарь
  shop: "#a78bfa", // фиолет
  market: "#34cfc0", // бирюза
} as const;

/** Google Street View по координатам (Maps URLs API — без ключа). */
export function streetViewUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;
}

/** Маршрут до точки в Google Maps. */
export function directionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}
