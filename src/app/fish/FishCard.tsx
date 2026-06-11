"use client";

import { useState } from "react";
import Link from "next/link";
import { Scale, CalendarDays, Anchor, ChefHat, Lightbulb } from "lucide-react";
import type { FishInfo } from "@/lib/fish-data";

export default function FishCard({
  fish,
  index,
}: {
  fish: FishInfo;
  index: number;
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <article
      className="glass-card overflow-hidden animate-fade-in-up"
      style={{ animationDelay: `${Math.min(index * 0.08, 0.5)}s` }}
    >
      {/* Изображение или фолбэк */}
      <div className="relative h-48 bg-gradient-to-br from-deep-700 via-deep-800 to-caspian-900">
        {!imgError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={fish.image}
            alt={fish.species}
            className="h-full w-full object-cover"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2">
            <span className="text-6xl">{fish.emoji}</span>
            <span className="text-xs text-white/30">
              фото: public{fish.image}
            </span>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-deep-950/90 to-transparent px-5 pb-3 pt-10">
          <h2 className="text-2xl font-extrabold">{fish.species}</h2>
          <p className="text-xs italic text-white/50">{fish.latin}</p>
        </div>
      </div>

      <div className="p-5">
        <p className="text-sm leading-relaxed text-white/70">
          {fish.description}
        </p>

        {/* Мета */}
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5">
            <Scale className="h-3.5 w-3.5 text-caspian-300" />
            {fish.avgWeight}
          </span>
          <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5">
            <CalendarDays className="h-3.5 w-3.5 text-caspian-300" />
            {fish.season}
          </span>
          <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5">
            <Anchor className="h-3.5 w-3.5 text-coral-300" />
            {fish.role}
          </span>
        </div>

        {/* Факты */}
        <div className="mt-4 rounded-2xl border border-yellow-400/20 bg-yellow-400/5 p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-yellow-300">
            <Lightbulb className="h-3.5 w-3.5" />
            А вы знали?
          </p>
          <ul className="mt-2 space-y-2">
            {fish.facts.map((fact, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-sm leading-snug text-white/70"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-yellow-400/70" />
                {fact}
              </li>
            ))}
          </ul>
        </div>

        <Link
          href={`/dashboard/buyer/recipes?species=${encodeURIComponent(fish.species)}`}
          className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-coral-400/30 bg-coral-500/10 px-4 py-2.5 text-sm font-semibold text-coral-300 transition hover:bg-coral-500/20"
        >
          <ChefHat className="h-4 w-4" />
          Что из неё приготовить? AI подскажет
        </Link>
      </div>
    </article>
  );
}
