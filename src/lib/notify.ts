import { createSupabaseAdmin } from "@/lib/supabase";
import type { Catch, Profile, Seller } from "@/types/db";

/**
 * Отправка уведомлений покупателям о новом улове:
 * in-app (таблица notifications) + Telegram + WhatsApp (Green API).
 * Все внешние отправки — fire-and-forget, ошибки не валят основной поток.
 */

function isConfigured(value: string | undefined, placeholder: string): value is string {
  return Boolean(value && !value.includes(placeholder));
}

/** Inline-клавиатура Telegram (кнопки под сообщением). */
export interface TelegramInlineKeyboard {
  inline_keyboard: Array<
    Array<{ text: string; url?: string; callback_data?: string }>
  >;
}

export async function sendTelegramMessage(
  chatId: string,
  text: string,
  replyMarkup?: TelegramInlineKeyboard
): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!isConfigured(token, "AAF...")) return false;

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function sendWhatsAppMessage(
  phone: string,
  text: string
): Promise<boolean> {
  const instanceId = process.env.GREEN_API_ID_INSTANCE;
  const token = process.env.GREEN_API_TOKEN;
  const baseUrl = process.env.GREEN_API_BASE_URL ?? "https://api.green-api.com";
  if (!isConfigured(token, "your-green-api")) return false;
  if (!instanceId) return false;

  const digits = phone.replace(/\D/g, "");
  if (!digits) return false;

  try {
    const res = await fetch(
      `${baseUrl}/waInstance${instanceId}/sendMessage/${token}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId: `${digits}@c.us`, message: text }),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

interface PrefWithProfile {
  id: string;
  profile_id: string;
  species: string[];
  max_price_per_kg: number | null;
  min_weight_kg: number | null;
  notify_telegram: boolean;
  notify_whatsapp: boolean;
  profile: Pick<Profile, "id" | "phone" | "telegram_chat_id" | "full_name"> | null;
}

/**
 * Подбирает покупателей по их предпочтениям и рассылает уведомления.
 * Возвращает количество уведомлённых покупателей.
 */
export async function notifyBuyersAboutCatch(
  freshCatch: Catch,
  seller: Seller
): Promise<number> {
  const admin = createSupabaseAdmin();

  const { data } = await admin
    .from("buyer_preferences")
    .select(
      "id, profile_id, species, max_price_per_kg, min_weight_kg, notify_telegram, notify_whatsapp, profile:profiles(id, phone, telegram_chat_id, full_name)"
    );

  const prefs = (data as unknown as PrefWithProfile[]) ?? [];

  const matched = prefs.filter((p) => {
    const speciesOk =
      p.species.length === 0 || p.species.includes(freshCatch.species);
    const priceOk =
      p.max_price_per_kg == null ||
      freshCatch.price_per_kg <= p.max_price_per_kg;
    const weightOk =
      p.min_weight_kg == null || freshCatch.weight_kg >= p.min_weight_kg;
    return speciesOk && priceOk && weightOk;
  });

  if (matched.length === 0) return 0;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const sellerName = seller.company_name ?? "Рыбак CaspiFish";
  const title = `Свежий улов: ${freshCatch.species}`;
  const bodyText = `${freshCatch.species} — ${freshCatch.weight_kg} кг по ${freshCatch.price_per_kg} ₸/кг от «${sellerName}»`;
  const messengerText =
    `🐟 <b>Свежий улов на CaspiFish!</b>\n` +
    `━━━━━━━━━━━━━━\n\n` +
    `🐠 Рыба:  <b>${freshCatch.species}</b>\n` +
    `⚖️ Объём:  ${freshCatch.weight_kg} кг\n` +
    `💰 Цена:  ${freshCatch.price_per_kg.toLocaleString("ru-RU")} ₸/кг\n` +
    `👨‍✈️ Продавец:  ${sellerName}\n\n` +
    `━━━━━━━━━━━━━━\n` +
    `🛒 Успейте заказать первым:\n${appUrl}/dashboard/buyer`;

  // 1. In-app уведомления (одним батчем)
  await admin.from("notifications").insert(
    matched.map((p) => ({
      profile_id: p.profile_id,
      type: "new_catch",
      title,
      body: bodyText,
      payload: { catch_id: freshCatch.id, seller_id: seller.id },
    }))
  );

  // 2. Мессенджеры — параллельно, без ожидания идеального результата
  await Promise.allSettled(
    matched.flatMap((p) => {
      const jobs: Promise<boolean>[] = [];
      if (p.notify_telegram && p.profile?.telegram_chat_id) {
        jobs.push(
          sendTelegramMessage(p.profile.telegram_chat_id, messengerText, {
            inline_keyboard: [
              [
                {
                  text: "🛒 Купить партию целиком",
                  callback_data: `order:buy:${freshCatch.id}`,
                },
              ],
            ],
          })
        );
      }
      if (p.notify_whatsapp && p.profile?.phone) {
        // WhatsApp не понимает HTML-теги — шлём чистый текст
        jobs.push(
          sendWhatsAppMessage(
            p.profile.phone,
            messengerText.replace(/<\/?b>/g, "")
          )
        );
      }
      return jobs;
    })
  );

  return matched.length;
}
