"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import {
  ChefHat,
  Clock,
  Users,
  Flame,
  Lightbulb,
  Sparkles,
  Loader2,
} from "lucide-react";
import { CASPIAN_SPECIES } from "@/lib/constants";
import type { Recipe } from "@/app/api/recipes/route";

const DIFFICULTY_COLORS: Record<string, string> = {
  легко: "bg-emerald-400/15 text-emerald-300 border-emerald-400/30",
  средне: "bg-yellow-400/15 text-yellow-300 border-yellow-400/30",
  "шеф-уровень": "bg-coral-500/15 text-coral-300 border-coral-500/30",
};

const LOADING_PHRASES = [
  "Шеф разделывает рыбу...",
  "Подбираем специи...",
  "Пробуем на соль...",
  "Записываем секреты шефа...",
];

export default function RecipeGenerator() {
  const searchParams = useSearchParams();
  const initialSpecies = searchParams.get("species");

  const [species, setSpecies] = useState<string>(
    initialSpecies && (CASPIAN_SPECIES as readonly string[]).includes(initialSpecies)
      ? initialSpecies
      : ""
  );
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [phrase, setPhrase] = useState(LOADING_PHRASES[0]);
  const autoStarted = useRef(false);

  async function generate(forSpecies: string) {
    if (!forSpecies) {
      toast.error("Сначала выберите рыбу");
      return;
    }
    setLoading(true);
    setRecipes([]);

    try {
      const res = await fetch("/api/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ species: forSpecies }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка генерации");
      setRecipes(data.recipes);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Что-то пошло не так");
    } finally {
      setLoading(false);
    }
  }

  // Пришли с карточки улова — генерируем сразу
  useEffect(() => {
    if (species && !autoStarted.current) {
      autoStarted.current = true;
      void generate(species);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Меняем фразы во время загрузки
  useEffect(() => {
    if (!loading) return;
    const interval = setInterval(() => {
      setPhrase(
        LOADING_PHRASES[Math.floor(Math.random() * LOADING_PHRASES.length)]
      );
    }, 1800);
    return () => clearInterval(interval);
  }, [loading]);

  return (
    <div className="space-y-6">
      {/* Выбор рыбы */}
      <div className="glass-card p-6">
        <div className="flex flex-wrap gap-2">
          {CASPIAN_SPECIES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpecies(s)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                species === s
                  ? "border-coral-400/60 bg-coral-500/20 text-coral-200 shadow-glow-coral"
                  : "border-white/10 bg-white/5 text-white/50 hover:bg-white/10"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => generate(species)}
          disabled={loading || !species}
          className="btn-coral mt-5 flex w-full items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              {phrase}
            </>
          ) : (
            <>
              <Sparkles className="h-5 w-5" />
              {recipes.length > 0 ? "Ещё варианты" : "Придумать рецепты"}
            </>
          )}
        </button>
      </div>

      {/* Рецепты */}
      {recipes.map((recipe, i) => (
        <article
          key={`${recipe.title}-${i}`}
          className="glass-card p-6 animate-fade-in-up"
          style={{ animationDelay: `${i * 0.12}s` }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">{recipe.title}</h2>
              <p className="mt-1 text-sm text-white/55">{recipe.description}</p>
            </div>
            <ChefHat className="h-6 w-6 shrink-0 text-coral-300" />
          </div>

          {/* Мета */}
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5">
              <Clock className="h-3.5 w-3.5 text-caspian-300" />
              {recipe.time_minutes} мин
            </span>
            <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5">
              <Users className="h-3.5 w-3.5 text-caspian-300" />
              {recipe.servings} порц.
            </span>
            <span
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-semibold ${
                DIFFICULTY_COLORS[recipe.difficulty] ?? DIFFICULTY_COLORS["средне"]
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              {recipe.difficulty}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-5">
            {/* Ингредиенты */}
            <div className="md:col-span-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white/40">
                Ингредиенты
              </h3>
              <ul className="mt-3 space-y-2">
                {recipe.ingredients.map((ing, j) => (
                  <li key={j} className="flex items-start gap-2 text-sm text-white/70">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-caspian-400" />
                    {ing}
                  </li>
                ))}
              </ul>
            </div>

            {/* Шаги */}
            <div className="md:col-span-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white/40">
                Приготовление
              </h3>
              <ol className="mt-3 space-y-3">
                {recipe.steps.map((step, j) => (
                  <li key={j} className="flex gap-3 text-sm text-white/70">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-caspian-400/20 text-xs font-bold text-caspian-300">
                      {j + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Совет шефа */}
          {recipe.chef_tip && (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-yellow-400/25 bg-yellow-400/10 p-4">
              <Lightbulb className="h-5 w-5 shrink-0 text-yellow-300" />
              <p className="text-sm text-white/75">
                <span className="font-semibold text-yellow-300">Совет шефа: </span>
                {recipe.chef_tip}
              </p>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
