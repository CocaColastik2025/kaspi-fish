import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServer } from "@/lib/supabase";
import { askGeminiJSON } from "@/lib/gemini";
import { CASPIAN_SPECIES } from "@/lib/constants";

export const maxDuration = 30;

/** Результат разбора голосового/текстового описания улова. */
interface ParsedCatch {
  species: string | null;
  weight_kg: number | null;
  price_per_kg: number | null;
  description: string | null;
}

export async function POST(request: Request) {
  try {
    const { text } = (await request.json()) as { text?: string };
    if (!text || text.trim().length < 3) {
      return NextResponse.json({ error: "Пустой текст" }, { status: 400 });
    }

    const supabase = createSupabaseServer(cookies());
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const parsed = await askGeminiJSON<ParsedCatch>(
      `Рыбак продиктовал информацию о своём улове:\n\n"${text}"\n\n` +
        `Извлеки данные и верни JSON ровно такой структуры:\n` +
        `{\n` +
        `  "species": string|null,      // вид рыбы СТРОГО из списка: ${CASPIAN_SPECIES.join(", ")}. Если назван синоним или падежная форма — приведи к списку. Нет в списке — null\n` +
        `  "weight_kg": number|null,    // вес в килограммах (переведи тонны/центнеры в кг)\n` +
        `  "price_per_kg": number|null, // цена за кг в тенге\n` +
        `  "description": string|null   // прочие детали одной фразой (свежесть, размер, место)\n` +
        `}`,
      {
        system:
          "Ты — парсер голосовых сообщений рыбаков Каспия. Говорят бытовым языком, " +
          "часто с числами прописью («полтора центнера», «по восемьсот»). " +
          "Извлекай данные аккуратно, не выдумывай отсутствующие значения.",
      }
    );

    return NextResponse.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Ошибка разбора";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
