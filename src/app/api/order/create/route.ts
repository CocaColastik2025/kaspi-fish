import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServer } from "@/lib/supabase";
import { createOrderCore } from "@/lib/orders";

export const maxDuration = 30;

/**
 * Заказ с сайта: auth через сессию, дальше — общее ядро
 * (то же самое использует Telegram-бот через /api/telegram/action).
 */
export async function POST(request: Request) {
  try {
    const { catchId } = (await request.json()) as { catchId?: string };
    if (!catchId) {
      return NextResponse.json({ error: "Укажите партию" }, { status: 400 });
    }

    const supabase = createSupabaseServer(cookies());
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const result = await createOrderCore(catchId, user.id);
    if (!result.ok) {
      return NextResponse.json({ error: result.message }, { status: 409 });
    }

    return NextResponse.json({ ok: true, message: result.message });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Внутренняя ошибка";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
