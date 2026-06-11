import { NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase";
import {
  loadOrderBundle,
  createOrderCore,
  confirmOrderCore,
  rejectOrderCore,
  completeOrderCore,
} from "@/lib/orders";

export const maxDuration = 30;

/**
 * Действия с заказами из Telegram-бота (inline-кнопки).
 * Авторизация: заголовок x-bot-token должен совпадать с токеном бота,
 * плюс chat_id нажавшего должен принадлежать нужной стороне сделки.
 */
export async function POST(request: Request) {
  try {
    if (
      request.headers.get("x-bot-token") !== process.env.TELEGRAM_BOT_TOKEN
    ) {
      return NextResponse.json(
        { ok: false, message: "Недостаточно прав" },
        { status: 401 }
      );
    }

    const { action, orderId, chatId } = (await request.json()) as {
      action?: string;
      orderId?: string;
      chatId?: string;
    };
    if (!action || !orderId || !chatId) {
      return NextResponse.json(
        { ok: false, message: "Неверный запрос" },
        { status: 400 }
      );
    }

    // Покупка из уведомления о новом улове: orderId здесь — это id ПАРТИИ
    if (action === "buy") {
      const admin = createSupabaseAdmin();
      const { data: profiles } = await admin
        .from("profiles")
        .select("id, role")
        .eq("telegram_chat_id", chatId)
        .limit(2);

      // Один Telegram может быть привязан к двум аккаунтам — выбираем покупателя
      const buyerProfile =
        profiles?.find((p) => p.role === "buyer") ?? profiles?.[0];

      if (!buyerProfile) {
        return NextResponse.json(
          {
            ok: false,
            message:
              "Сначала привяжите Telegram к профилю: /start → «Поделиться номером»",
          },
          { status: 403 }
        );
      }

      const result = await createOrderCore(orderId, buyerProfile.id);
      return NextResponse.json(result);
    }

    const bundle = await loadOrderBundle(orderId);
    if (!bundle) {
      return NextResponse.json(
        { ok: false, message: "Заказ не найден" },
        { status: 404 }
      );
    }

    if (action === "confirm" || action === "reject") {
      // Только продавец этого заказа
      if (!bundle.sellerChatId || bundle.sellerChatId !== chatId) {
        return NextResponse.json(
          { ok: false, message: "Эта кнопка доступна только продавцу заказа" },
          { status: 403 }
        );
      }
      const result =
        action === "confirm"
          ? await confirmOrderCore(orderId)
          : await rejectOrderCore(orderId);
      return NextResponse.json(result);
    }

    if (action === "received") {
      // Только покупатель этого заказа
      if (
        !bundle.buyer?.telegram_chat_id ||
        bundle.buyer.telegram_chat_id !== chatId
      ) {
        return NextResponse.json(
          { ok: false, message: "Эта кнопка доступна только покупателю заказа" },
          { status: 403 }
        );
      }
      const result = await completeOrderCore(orderId);
      return NextResponse.json(result);
    }

    return NextResponse.json(
      { ok: false, message: "Неизвестное действие" },
      { status: 400 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Внутренняя ошибка";
    return NextResponse.json({ ok: false, message }, { status: 500 });
  }
}
