import { createSupabaseAdmin } from "@/lib/supabase";
import { sendTelegramMessage } from "@/lib/notify";
import type { Order } from "@/types/db";

/**
 * Ядро жизненного цикла заказа: подтвердить / отклонить / завершить.
 * Используется и server actions сайта, и Telegram-ботом (через /api/telegram/action).
 * Identity вызывающего проверяют САМИ вызывающие — здесь только бизнес-логика.
 */

export interface OrderActionResult {
  ok: boolean;
  /** Короткий ответ для тоста / answerCallbackQuery. */
  message: string;
  /** Строка-приписка к исходному TG-сообщению (для editMessageText). */
  statusLine?: string;
}

export interface OrderBundle {
  order: Order;
  catchItem: {
    id: string;
    species: string;
    weight_kg: number;
    price_per_kg: number;
  } | null;
  seller: {
    id: string;
    profile_id: string;
    company_name: string | null;
    whatsapp_phone: string | null;
  } | null;
  sellerChatId: string | null;
  buyer: {
    id: string;
    full_name: string | null;
    phone: string | null;
    telegram_chat_id: string | null;
  } | null;
}

export function buildWhatsAppLink(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^8/, "7");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Собирает заказ со всеми участниками (admin-клиент, RLS обходится). */
export async function loadOrderBundle(
  orderId: string
): Promise<OrderBundle | null> {
  const admin = createSupabaseAdmin();

  const { data: order } = await admin
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle<Order>();
  if (!order) return null;

  const [{ data: catchItem }, { data: seller }, { data: buyer }] =
    await Promise.all([
      admin
        .from("catches")
        .select("id, species, weight_kg, price_per_kg")
        .eq("id", order.catch_id)
        .maybeSingle(),
      admin
        .from("sellers")
        .select("id, profile_id, company_name, whatsapp_phone")
        .eq("id", order.seller_id)
        .maybeSingle(),
      admin
        .from("profiles")
        .select("id, full_name, phone, telegram_chat_id")
        .eq("id", order.buyer_id)
        .maybeSingle(),
    ]);

  let sellerChatId: string | null = null;
  if (seller) {
    const { data: sellerProfile } = await admin
      .from("profiles")
      .select("telegram_chat_id")
      .eq("id", seller.profile_id)
      .maybeSingle();
    sellerChatId = sellerProfile?.telegram_chat_id ?? null;
  }

  return { order, catchItem, seller, sellerChatId, buyer };
}

/**
 * Создание заказа (партия целиком) от имени покупателя.
 * Используется сайтом (после auth) и Telegram-ботом (после привязки chat_id).
 */
export async function createOrderCore(
  catchId: string,
  buyerId: string
): Promise<OrderActionResult> {
  const admin = createSupabaseAdmin();

  const { data: item } = await admin
    .from("catches")
    .select("*, seller:sellers(id, profile_id, company_name)")
    .eq("id", catchId)
    .maybeSingle<{
      id: string;
      species: string;
      weight_kg: number;
      price_per_kg: number;
      status: string;
      seller: {
        id: string;
        profile_id: string;
        company_name: string | null;
      } | null;
    }>();

  if (!item || !item.seller) {
    return { ok: false, message: "Партия не найдена" };
  }
  if (item.status !== "available") {
    return { ok: false, message: "Эта партия уже продана или зарезервирована" };
  }
  if (item.seller.profile_id === buyerId) {
    return { ok: false, message: "Нельзя заказать собственный улов" };
  }

  // Партия продаётся только целиком
  const quantityKg = item.weight_kg;
  const totalPrice = Math.round(quantityKg * item.price_per_kg);

  const { data: order, error: insertError } = await admin
    .from("orders")
    .insert({
      catch_id: item.id,
      buyer_id: buyerId,
      seller_id: item.seller.id,
      quantity_kg: quantityKg,
      total_price: totalPrice,
      status: "pending",
    })
    .select("*")
    .single<Order>();

  if (insertError || !order) {
    return { ok: false, message: "Не удалось создать заказ" };
  }

  // Снимаем партию с витрины до решения продавца
  await admin
    .from("catches")
    .update({ status: "reserved" })
    .eq("id", item.id)
    .eq("status", "available");

  // Уведомляем продавца: in-app + Telegram с кнопками решения
  const { data: buyerProfile } = await admin
    .from("profiles")
    .select("full_name, phone")
    .eq("id", buyerId)
    .maybeSingle();

  await admin.from("notifications").insert({
    profile_id: item.seller.profile_id,
    type: "order",
    title: `Новый заказ: ${item.species} ${quantityKg} кг`,
    body: `${buyerProfile?.full_name ?? "Покупатель"} покупает партию целиком за ${totalPrice.toLocaleString("ru-RU")} ₸`,
    payload: { order_id: order.id, catch_id: item.id },
  });

  const { data: sellerProfile } = await admin
    .from("profiles")
    .select("telegram_chat_id")
    .eq("id", item.seller.profile_id)
    .maybeSingle();

  if (sellerProfile?.telegram_chat_id) {
    await sendTelegramMessage(
      sellerProfile.telegram_chat_id,
      `🛒 <b>Новый заказ!</b>\n` +
        `━━━━━━━━━━━━━━\n\n` +
        `🐠 Рыба:  <b>${item.species}</b>\n` +
        `⚖️ Объём:  ${quantityKg} кг (партия целиком)\n` +
        `💰 Сумма:  <b>${totalPrice.toLocaleString("ru-RU")} ₸</b>\n\n` +
        `👤 Покупатель:  ${buyerProfile?.full_name ?? "—"}\n` +
        (buyerProfile?.phone ? `📞 Телефон:  ${buyerProfile.phone}\n` : "") +
        `\n━━━━━━━━━━━━━━\n` +
        `Выберите действие 👇`,
      {
        inline_keyboard: [
          [
            { text: "✅ Подтвердить", callback_data: `order:confirm:${order.id}` },
            { text: "❌ Отклонить", callback_data: `order:reject:${order.id}` },
          ],
        ],
      }
    );
  }

  return {
    ok: true,
    message: `Заказ оформлен: ${item.species}, ${quantityKg} кг за ${totalPrice.toLocaleString("ru-RU")} ₸`,
    statusLine: "🛒 Заказ оформлен — ждём подтверждения продавца",
  };
}

/** Продавец подтверждает заказ: списание объёма + уведомления покупателю. */
export async function confirmOrderCore(
  orderId: string
): Promise<OrderActionResult> {
  const admin = createSupabaseAdmin();
  const bundle = await loadOrderBundle(orderId);
  if (!bundle) return { ok: false, message: "Заказ не найден" };

  // Гард от гонок: меняем статус только из pending
  const { data: updated } = await admin
    .from("orders")
    .update({ status: "confirmed" })
    .eq("id", orderId)
    .eq("status", "pending")
    .select("*")
    .maybeSingle<Order>();

  if (!updated) {
    return { ok: false, message: "Заказ уже обработан ранее" };
  }

  const { order, catchItem, seller, buyer } = bundle;
  const species = catchItem?.species ?? "рыба";
  const sellerName = seller?.company_name ?? "Рыбак CaspiFish";

  // Партия продаётся целиком → после подтверждения она продана
  if (catchItem) {
    await admin
      .from("catches")
      .update({ status: "sold" })
      .eq("id", catchItem.id);
  }

  // In-app покупателю
  await admin.from("notifications").insert({
    profile_id: order.buyer_id,
    type: "order",
    title: `Заказ подтверждён: ${species} ${order.quantity_kg} кг`,
    body: `«${sellerName}» подтвердил заказ на ${order.total_price} ₸. Свяжитесь с продавцом для оплаты и доставки.`,
    payload: { order_id: order.id },
  });

  // Telegram покупателю: WhatsApp-кнопка + подтверждение получения
  if (buyer?.telegram_chat_id) {
    const buttons: Array<
      Array<{ text: string; url?: string; callback_data?: string }>
    > = [];
    if (seller?.whatsapp_phone) {
      buttons.push([
        {
          text: "💬 Оплатить и договориться о доставке",
          url: buildWhatsAppLink(
            seller.whatsapp_phone,
            `🌊 Здравствуйте! Мой заказ подтверждён на CaspiFish.\n\n` +
              `📦 Заказ №${order.id.slice(0, 8)}\n` +
              `🐠 ${species} — ${order.quantity_kg} кг\n` +
              `💰 Итого: ${order.total_price.toLocaleString("ru-RU")} ₸\n\n` +
              `Хочу оплатить и договориться о доставке 🚚`
          ),
        },
      ]);
    }
    buttons.push([
      { text: "✅ Я получил заказ", callback_data: `order:received:${order.id}` },
    ]);

    await sendTelegramMessage(
      buyer.telegram_chat_id,
      `✅ <b>Ваш заказ подтверждён!</b>\n` +
        `━━━━━━━━━━━━━━\n\n` +
        `🐠 Рыба:  <b>${species}</b>\n` +
        `⚖️ Объём:  ${order.quantity_kg} кг\n` +
        `💰 К оплате:  <b>${order.total_price.toLocaleString("ru-RU")} ₸</b>\n` +
        `👨‍✈️ Продавец:  ${sellerName}\n\n` +
        `━━━━━━━━━━━━━━\n` +
        `💬 Обсудите оплату и доставку в WhatsApp,\n` +
        `а после получения нажмите ✅ ниже`,
      { inline_keyboard: buttons }
    );
  }

  return {
    ok: true,
    message: `Заказ подтверждён: ${species} ${order.quantity_kg} кг`,
    statusLine: "✅ Подтверждено",
  };
}

/** Продавец отклоняет заказ. */
export async function rejectOrderCore(
  orderId: string
): Promise<OrderActionResult> {
  const admin = createSupabaseAdmin();
  const bundle = await loadOrderBundle(orderId);
  if (!bundle) return { ok: false, message: "Заказ не найден" };

  const { data: updated } = await admin
    .from("orders")
    .update({ status: "cancelled" })
    .eq("id", orderId)
    .eq("status", "pending")
    .select("*")
    .maybeSingle<Order>();

  if (!updated) {
    return { ok: false, message: "Заказ уже обработан ранее" };
  }

  const { order, catchItem, seller, buyer } = bundle;
  const species = catchItem?.species ?? "рыба";
  const sellerName = seller?.company_name ?? "Рыбак CaspiFish";

  // Возвращаем партию на витрину
  if (catchItem) {
    await admin
      .from("catches")
      .update({ status: "available" })
      .eq("id", catchItem.id)
      .eq("status", "reserved");
  }

  await admin.from("notifications").insert({
    profile_id: order.buyer_id,
    type: "order",
    title: `Заказ отклонён: ${species}`,
    body: `«${sellerName}» не может выполнить заказ. Выберите другую партию на витрине.`,
    payload: { order_id: order.id },
  });

  if (buyer?.telegram_chat_id) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    await sendTelegramMessage(
      buyer.telegram_chat_id,
      `😔 <b>Заказ отклонён</b>\n` +
        `━━━━━━━━━━━━━━\n\n` +
        `🐠 Рыба:  ${species}\n` +
        `⚖️ Объём:  ${order.quantity_kg} кг\n` +
        `👨‍✈️ Продавец:  ${sellerName}\n\n` +
        `━━━━━━━━━━━━━━\n` +
        `Не расстраивайтесь — на витрине много\n` +
        `другого свежего улова 🐟\n${appUrl}/dashboard/buyer`
    );
  }

  return {
    ok: true,
    message: "Заказ отклонён",
    statusLine: "❌ Отклонено",
  };
}

/** Покупатель подтверждает получение: сделка завершена. */
export async function completeOrderCore(
  orderId: string
): Promise<OrderActionResult> {
  const admin = createSupabaseAdmin();
  const bundle = await loadOrderBundle(orderId);
  if (!bundle) return { ok: false, message: "Заказ не найден" };

  const { data: updated } = await admin
    .from("orders")
    .update({ status: "completed" })
    .eq("id", orderId)
    .eq("status", "confirmed")
    .select("*")
    .maybeSingle<Order>();

  if (!updated) {
    return {
      ok: false,
      message: "Заказ не в статусе «подтверждён» — завершить нельзя",
    };
  }

  const { order, catchItem, seller, sellerChatId, buyer } = bundle;
  const species = catchItem?.species ?? "рыба";

  if (seller) {
    await admin.from("notifications").insert({
      profile_id: seller.profile_id,
      type: "order",
      title: `Сделка завершена: ${species} ${order.quantity_kg} кг 🎉`,
      body: `${buyer?.full_name ?? "Покупатель"} подтвердил получение заказа на ${order.total_price} ₸.`,
      payload: { order_id: order.id },
    });
  }

  if (sellerChatId) {
    await sendTelegramMessage(
      sellerChatId,
      `🎉 <b>Сделка завершена!</b>\n` +
        `━━━━━━━━━━━━━━\n\n` +
        `🐠 Рыба:  ${species}\n` +
        `⚖️ Объём:  ${order.quantity_kg} кг\n` +
        `💰 Сумма:  <b>${order.total_price.toLocaleString("ru-RU")} ₸</b>\n\n` +
        `👤 ${buyer?.full_name ?? "Покупатель"} подтвердил получение\n\n` +
        `━━━━━━━━━━━━━━\n` +
        `Отличная работа! Так держать 💪🌊`
    );
  }

  return {
    ok: true,
    message: "Получение подтверждено — сделка завершена!",
    statusLine: "🎉 Получено покупателем",
  };
}
