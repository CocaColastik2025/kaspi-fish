import Link from "next/link";
import {
  ArrowLeft,
  ShoppingCart,
  MessageCircle,
  PackageCheck,
} from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { ORDER_STATUS_LABELS, type BuyerOrder } from "@/types/db";
import { completeOrder } from "./actions";

export const metadata = {
  title: "Мои заказы — CaspiFish",
};

const STATUS_BADGES: Record<string, string> = {
  pending: "border-yellow-400/30 bg-yellow-400/15 text-yellow-300",
  confirmed: "border-emerald-400/30 bg-emerald-400/15 text-emerald-300",
  completed: "border-caspian-400/30 bg-caspian-400/15 text-caspian-300",
  cancelled: "border-white/15 bg-white/5 text-white/40",
};

export default async function BuyerOrdersPage() {
  const { supabase, profile } = await requireProfile("buyer");

  const { data } = await supabase
    .from("orders")
    .select(
      "*, catch:catches(species, price_per_kg, catch_date), seller:sellers(company_name, whatsapp_phone)"
    )
    .eq("buyer_id", profile.id)
    .order("created_at", { ascending: false });

  const orders = (data as unknown as BuyerOrder[]) ?? [];

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-in-up">
      <Link
        href="/dashboard/buyer"
        className="flex w-fit items-center gap-2 text-sm text-white/50 transition hover:text-white/80"
      >
        <ArrowLeft className="h-4 w-4" />
        К витрине
      </Link>

      <div>
        <h1 className="text-3xl font-bold">Мои заказы 🛒</h1>
        <p className="mt-1 text-white/50">
          Статусы обновляются, как только продавец принимает решение
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="glass-card flex flex-col items-center p-12 text-center">
          <ShoppingCart className="h-12 w-12 text-caspian-300/40" />
          <p className="mt-4 font-semibold">Заказов пока нет</p>
          <p className="mt-1 text-sm text-white/45">
            Найдите свежий улов на витрине и нажмите «Заказать»
          </p>
          <Link href="/dashboard/buyer" className="btn-coral mt-6">
            К витрине
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="glass-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-bold">
                    {order.catch?.species ?? "Партия"} · {order.quantity_kg} кг
                  </p>
                  <p className="mt-0.5 text-sm text-white/50">
                    {order.seller?.company_name ?? "Рыбак CaspiFish"}
                    {order.catch?.catch_date && ` · улов ${order.catch.catch_date}`}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-caspian-300">
                    {order.total_price.toLocaleString("ru-RU")} ₸
                  </p>
                  <span
                    className={`mt-1 inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGES[order.status]}`}
                  >
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                <p className="text-xs text-white/35">
                  {new Date(order.created_at).toLocaleString("ru-RU")}
                </p>
                {order.status === "confirmed" && (
                  <div className="flex flex-wrap gap-2">
                    {order.seller?.whatsapp_phone && (
                      <a
                        href={`https://wa.me/${order.seller.whatsapp_phone.replace(/\D/g, "").replace(/^8/, "7")}?text=${encodeURIComponent(
                          `🌊 Здравствуйте! Мой заказ подтверждён на CaspiFish.\n\n` +
                            `📦 Заказ №${order.id.slice(0, 8)}\n` +
                            `🐠 ${order.catch?.species} — ${order.quantity_kg} кг\n` +
                            `💰 Итого: ${order.total_price.toLocaleString("ru-RU")} ₸\n\n` +
                            `Хочу оплатить и договориться о доставке 🚚`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-400/20"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Оплата и доставка
                      </a>
                    )}
                    <form action={completeOrder.bind(null, order.id)}>
                      <button
                        type="submit"
                        className="flex items-center gap-1.5 rounded-xl border border-caspian-400/30 bg-caspian-400/10 px-3 py-1.5 text-xs font-semibold text-caspian-300 transition hover:bg-caspian-400/20"
                      >
                        <PackageCheck className="h-3.5 w-3.5" />
                        Я получил заказ
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
