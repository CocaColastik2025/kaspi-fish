"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { X, Eye } from "lucide-react";
import { streetViewUrl } from "@/lib/constants";

/**
 * Кнопка Street View: открывает панораму Google в модалке (Maps Embed API).
 * Если NEXT_PUBLIC_GOOGLE_MAPS_API_KEY не задан — фолбэк на внешнюю ссылку.
 * Модалка рендерится порталом в body: внутри Leaflet-попапов есть transform,
 * который ломает position:fixed.
 */
export default function StreetViewButton({
  lat,
  lng,
  name,
  className,
}: {
  lat: number;
  lng: number;
  name: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  const buttonClass =
    className ??
    "flex items-center justify-center gap-1.5 rounded-xl border border-caspian-400/30 bg-caspian-400/10 px-3 py-2 text-xs font-semibold text-caspian-300 transition hover:bg-caspian-400/20";

  // Без ключа — открываем Google Maps в новой вкладке
  if (!apiKey) {
    return (
      <a
        href={streetViewUrl(lat, lng)}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass}
      >
        <Eye className="h-3.5 w-3.5" /> Street View
      </a>
    );
  }

  const embedSrc =
    `https://www.google.com/maps/embed/v1/streetview` +
    `?key=${apiKey}&location=${lat},${lng}&fov=90`;

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonClass}>
        <Eye className="h-3.5 w-3.5" /> Street View
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-deep-950/80 p-4 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          >
            <div
              className="w-full max-w-3xl overflow-hidden rounded-3xl border border-white/15 bg-deep-800/95 shadow-glass"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-3">
                <p className="font-bold">
                  👁️ {name}
                  <span className="ml-2 text-xs font-normal text-white/40">
                    Google Street View
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="text-white/40 transition hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <iframe
                src={embedSrc}
                className="h-[60vh] w-full border-0"
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title={`Street View — ${name}`}
              />
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
