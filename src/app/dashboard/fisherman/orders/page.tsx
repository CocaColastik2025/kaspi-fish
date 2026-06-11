import Link from "next/link";
import {
  ArrowLeft,
  ShoppingCart,
  CheckCircle2,
  XCircle,
  Phone,
} from "lucide-react";
import { requireProfile, ensureSeller } from "@/lib/auth";
import { ORDER_STATUS_LABELS, type SellerOrder } from "@/types/db";
import { confirmOrder, rejectOrder } from "./actions";

export const metadata = {
  title: "Заказы — CaspiFish",
};

const STATUS_BADGES: Record<string, string> = {
  pending: "border-yellow-400/30 bg-yellow-400/15 text-yellow-300",
  confirmed: "border-emerald-400/30 bg-emerald-400/15 text-emerald-300",
  completed: "border-caspian-400/30 bg-caspian-400/15 text-caspian-300",
  cancelled: "border-white/15 bg-white/5 text-white/40",
};

export default async function SellerOrdersPage() {
  const { supabase, profile } = await requireProfile("fisherman");
  const seller = await ensureSeller(profile);

  const { data } = await supabase
    .from("orders")
    .select(
      "*, catch:catches(species, price_per_kg, weight_kg), buyer:profiles(full_name, phone)"
    )
    .eq("seller_id", seller?.id ?? "")
    .order("created_at", { ascending: false });

  const orders = (data as unknown as SellerOrder[]) ?? [];
  const pending = orders.filter((o) => o.status === "pending");
  const rest = orders.filter((o) => o.status !== "pending");

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-in-up">
      <Link
        href="/dashboard/fisherman"
        className="flex w-fit items-center gap-2 text-sm text-white/50 transition hover:text-white/80"
      >
        <ArrowLeft className="h-4 w-4" />
        К дашборду
      </Link>

      <div>
        <h1 className="text-3xl font-bold">Заказы 🛒</h1>
        <p className="mt-1 text-white/50">
          Подтверждайте заказы — покупатель сразу получит уведомление
        </p>
      </div>

      {orders.length === 0 && (
        <div className="glass-card flex flex-col items-center p-12 text-center">
          <ShoppingCart className="h-12 w-12 text-caspian-300/40" />
          <p className="mt-4 font-semibold">Заказов пока нет</p>
          <p className="mt-1 text-sm text-white/45">
            Публикуйте улов — покупатели уже настроили уведомления
          </p>
        </div>
      )}

      {/* Ожидают решения */}
      {pending.map((order) => (
        <div key={order.id} className="glass-card p-6">
          <OrderInfo order={order} />
          <div className="mt-5 flex gap-3">
            <form action={confirmOrder.bind(null, order.id)} className="flex-1">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500/80 px-4 py-3 font-semibold text-white transition hover:bg-emerald-500"
              >
                <CheckCircle2 className="h-5 w-5" />
                Подтвердить
              </button>
            </form>
            <form action={rejectOrder.bind(null, order.id)} className="flex-1">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-coral-600/80 px-4 py-3 font-semibold text-white transition hover:bg-coral-600"
              >
                <XCircle className="h-5 w-5" />
                Отклонить
              </button>
            </form>
          </div>
        </div>
      ))}

      {/* История */}
      {rest.length > 0 && (
        <section className="glass-card p-6">
          <h2 className="mb-4 text-lg font-bold">История</h2>
          <ul className="divide-y divide-white/10">
            {rest.map((order) => (
              <li key={order.id} className="py-4 first:pt-0 last:pb-0">
                <OrderInfo order={order} compact />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function OrderInfo({
  order,
  compact = false,
}: {
  order: SellerOrder;
  compact?: boolean;
}) {
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={compact ? "font-semibold" : "text-xl font-bold"}>
            {order.catch?.species ?? "Партия"} · {order.quantity_kg} кг
          </p>
          <p className="mt-0.5 text-sm text-white/50">
            {order.buyer?.full_name ?? "Покупатель"}
            {order.buyer?.phone && (
              <a
                href={`tel:${order.buyer.phone}`}
                className="ml-2 inline-flex items-center gap-1 text-caspian-300 hover:text-caspian-200"
              >
                <Phone className="h-3 w-3" />
                {order.buyer.phone}
              </a>
            )}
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
      <p className="mt-1 text-xs text-white/35">
        {new Date(order.created_at).toLocaleString("ru-RU")}
      </p>
    </div>
  );
}
