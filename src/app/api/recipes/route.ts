import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServer } from "@/lib/supabase";
import { askGeminiJSON } from "@/lib/gemini";
import { CASPIAN_SPECIES } from "@/lib/constants";

export const maxDuration = 60;

export interface Recipe {
  title: string;
  description: string;
  time_minutes: number;
  difficulty: "легко" | "средне" | "шеф-уровень";
  servings: number;
  ingredients: string[];
  steps: string[];
  chef_tip: string;
}

interface RecipesResponse {
  recipes: Recipe[];
}

export async function POST(request: Request) {
  try {
    const { species } = (await request.json()) as { species?: string };

    if (!species || !(CASPIAN_SPECIES as readonly string[]).includes(species)) {
      return NextResponse.json(
        { error: "Укажите вид рыбы из списка" },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServer(cookies());
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const data = await askGeminiJSON<RecipesResponse>(
      `Придумай 3 рецепта из рыбы «${species}» (свежий улов Каспийского моря):\n` +
        `1) простой домашний — на каждый день,\n` +
        `2) традиционный казахский или прикаспийский,\n` +
        `3) ресторанный — удивить гостей.\n\n` +
        `Верни JSON ровно такой структуры:\n` +
        `{\n` +
        `  "recipes": [\n` +
        `    {\n` +
        `      "title": string,                 // название блюда\n` +
        `      "description": string,           // 1-2 предложения, аппетитно\n` +
        `      "time_minutes": number,          // общее время\n` +
        `      "difficulty": "легко"|"средне"|"шеф-уровень",\n` +
        `      "servings": number,              // порций\n` +
        `      "ingredients": string[],         // с количествами («500 г филе»)\n` +
        `      "steps": string[],               // пошагово, коротко\n` +
        `      "chef_tip": string               // секрет приготовления\n` +
        `    }\n` +
        `  ]\n` +
        `}`,
      {
        system:
          "Ты — шеф-повар прикаспийской кухни из Актау. Рецепты практичные: " +
          "доступные в Казахстане продукты, реальные пропорции и время. Пиши по-русски, живо и аппетитно.",
        maxTokens: 8192,
      }
    );

    if (!data.recipes?.length) {
      return NextResponse.json(
        { error: "AI не смог придумать рецепты, попробуйте ещё раз" },
        { status: 500 }
      );
    }

    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Ошибка генерации";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
