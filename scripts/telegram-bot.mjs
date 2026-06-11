/**
 * CaspiFish — Telegram-бот (long polling, для локальной разработки и демо).
 *
 * Запуск в ОТДЕЛЬНОМ терминале (dev-сервер Next.js не нужен):
 *   node scripts/telegram-bot.mjs
 *
 * Что умеет:
 *   /start  — приветствие + Chat ID + кнопка «Поделиться номером»
 *   контакт — авто-привязка telegram_chat_id к профилю CaspiFish по телефону
 *   текст   — подсказка с Chat ID
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import TelegramBot from "node-telegram-bot-api";
import { createClient } from "@supabase/supabase-js";

// ---------- env из .env.local (без зависимости от dotenv) ----------
function loadEnv() {
  const file = readFileSync(resolve(process.cwd(), ".env.local"), "utf8");
  const env = {};
  for (const line of file.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return env;
}

const env = loadEnv();
const token = env.TELEGRAM_BOT_TOKEN;

if (!token || token.includes("AAF...")) {
  console.error("❌ TELEGRAM_BOT_TOKEN не задан в .env.local");
  process.exit(1);
}

const supabase =
  env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false },
      })
    : null;

const bot = new TelegramBot(token, { polling: true });
// ВАЖНО: fetch в Node резолвит "localhost" в IPv6 (::1), а Next dev слушает IPv4 —
// поэтому ходим строго на 127.0.0.1
const appUrl = (env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
  "localhost",
  "127.0.0.1"
);

console.log("🐟 CaspiFish бот запущен (long polling). Ctrl+C для остановки.");

// ---------- Inline-кнопки заказов: подтвердить / отклонить / получил ----------
bot.on("callback_query", async (query) => {
  const [scope, action, orderId] = (query.data || "").split(":");
  if (scope !== "order" || !action || !orderId) {
    await bot.answerCallbackQuery(query.id);
    return;
  }

  try {
    // Логика заказа живёт на сервере Next.js — бот лишь дергает API
    const res = await fetch(`${appUrl}/api/telegram/action`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-bot-token": token,
      },
      body: JSON.stringify({
        action,
        orderId,
        chatId: String(query.message?.chat.id ?? query.from.id),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      console.error(`⚠️ API ответил ${res.status}:`, data.message);
    }

    await bot.answerCallbackQuery(query.id, {
      text: (data.message || "Готово").slice(0, 190),
      show_alert: !data.ok,
    });

    // Успех: дописываем статус к сообщению и убираем кнопки
    if (data.ok && query.message) {
      await bot.editMessageText(
        `${query.message.text}\n\n${data.statusLine || "✅ Обработано"}`,
        {
          chat_id: query.message.chat.id,
          message_id: query.message.message_id,
        }
      );
    }
    console.log(`🔘 ${action} для заказа ${orderId.slice(0, 8)}: ${data.message}`);
  } catch (err) {
    console.error("Ошибка обработки кнопки:", err.message);
    await bot.answerCallbackQuery(query.id, {
      text: "Сервер CaspiFish недоступен — убедитесь, что npm run dev запущен",
      show_alert: true,
    });
  }
});

const DIVIDER = "━━━━━━━━━━━━━━";

const HELP_TEXT = (chatId) =>
  `🆔 Ваш Chat ID: <code>${chatId}</code>\n` +
  `${DIVIDER}\n\n` +
  `Привязать профиль можно двумя способами:\n\n` +
  `📲 Нажмите кнопку ниже — привяжу автоматически\n` +
  `✍️ Или вставьте Chat ID вручную:\n` +
  `      CaspiFish → «Умный фильтр» → Telegram`;

const SHARE_KEYBOARD = {
  reply_markup: {
    keyboard: [[{ text: "📱 Поделиться номером", request_contact: true }]],
    resize_keyboard: true,
    one_time_keyboard: true,
  },
  parse_mode: "HTML",
};

bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  await bot.sendMessage(
    chatId,
    `🌊 <b>Добро пожаловать в CaspiFish!</b>\n` +
      `${DIVIDER}\n\n` +
      `Я — ваш помощник на платформе:\n\n` +
      `🐟 сообщу о свежем улове под ваши предпочтения\n` +
      `🛒 принесу заказы с кнопками подтверждения\n` +
      `🎉 отмечу завершение сделки\n\n` +
      HELP_TEXT(chatId),
    SHARE_KEYBOARD
  );
});

// Авто-привязка по номеру телефона
bot.on("contact", async (msg) => {
  const chatId = msg.chat.id;
  const phone = msg.contact?.phone_number;
  if (!phone) return;

  if (!supabase) {
    await bot.sendMessage(
      chatId,
      `Не настроен доступ к базе. Вставьте Chat ID вручную: <code>${chatId}</code>`,
      { parse_mode: "HTML" }
    );
    return;
  }

  try {
    // Сравниваем по последним 10 цифрам (+7 / 8 / без кода)
    const digits = phone.replace(/\D/g, "").slice(-10);

    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, phone")
      .not("phone", "is", null);

    const match = (profiles ?? []).find(
      (p) => p.phone && p.phone.replace(/\D/g, "").slice(-10) === digits
    );

    if (!match) {
      await bot.sendMessage(
        chatId,
        `😕 <b>Профиль не найден</b>\n` +
          `${DIVIDER}\n\n` +
          `Номер ${phone} не привязан ни к одному аккаунту CaspiFish.\n\n` +
          `✍️ Укажите этот номер в профиле на сайте\n` +
          `🆔 Или вставьте Chat ID вручную: <code>${chatId}</code>`,
        { parse_mode: "HTML" }
      );
      return;
    }

    await supabase
      .from("profiles")
      .update({ telegram_chat_id: String(chatId) })
      .eq("id", match.id);

    await bot.sendMessage(
      chatId,
      `✅ <b>Telegram привязан!</b>\n` +
        `${DIVIDER}\n\n` +
        `Рад знакомству, ${match.full_name || "друг"} 👋\n` +
        `Теперь все уведомления CaspiFish будут приходить сюда.\n\n` +
        `💡 Совет: включите Telegram в «Умном фильтре» на сайте — ` +
        `и свежий улов под ваши предпочтения не пройдёт мимо 🐟`,
      { parse_mode: "HTML", reply_markup: { remove_keyboard: true } }
    );
    console.log(`🔗 Привязан chat ${chatId} → профиль ${match.id}`);
  } catch (err) {
    console.error("Ошибка привязки:", err.message);
    await bot.sendMessage(
      chatId,
      `Что-то пошло не так. Вставьте Chat ID вручную: <code>${chatId}</code>`,
      { parse_mode: "HTML" }
    );
  }
});

// Любой другой текст — подсказка
bot.on("message", async (msg) => {
  if (msg.contact || (msg.text && msg.text.startsWith("/start"))) return;
  await bot.sendMessage(msg.chat.id, HELP_TEXT(msg.chat.id), SHARE_KEYBOARD);
});

bot.on("polling_error", (err) => {
  // 409 = запущена вторая копия бота
  console.error("Polling error:", err.message);
});
