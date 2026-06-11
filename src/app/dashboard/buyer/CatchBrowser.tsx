"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  Fish,
  Star,
  Leaf,
  Mic,
  Sparkles,
  Clock,
  TrendingDown,
  Scale,
  ChefHat,
  QrCode,
  MessageCircle,
  ShoppingCart,
  X,
  Loader2,
} from "lucide-react";
import { CASPIAN_SPECIES } from "@/lib/constants";
import type { BuyerPreference, CatchWithSeller } from "@/types/db";

/** wa.me-ссылка с предзаполненным сообщением (8XXX → 7XXX для Казахстана). */
function waLink(phone: string, item: CatchWithSeller): string {
  const digits = phone.replace(/\D/g, "").replace(/^8/, "7");
  const text =
    `🌊 Здравствуйте! Пишу с платформы CaspiFish.\n\n` +
    `Интересует ваш улов:\n` +
    `🐠 ${item.species} — ${item.weight_kg} кг\n` +
    `💰 ${item.price_per_kg.toLocaleString("ru-RU")} ₸/кг\n` +
    `📅 Улов: ${item.catch_date}\n\n` +
    `Подскажите, актуально? 🙂`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

type SortKey = "fresh" | "cheap" | "heavy";

const SORTS: { key: SortKey; label: string; icon: typeof Clock }[] = [
  { key: "fresh", label: "Сначала свежие", icon: Clock },
  { key: "cheap", label: "Дешевле", icon: TrendingDown },
  { key: "heavy", label: "Крупнее партия", icon: Scale },
];

export default function CatchBrowser({
  catches,
  preference,
}: {
  catches: CatchWithSeller[];
  preference: BuyerPreference | null;
}) {
  const hasPrefs =
    preference !== null &&
    (preference.species.length > 0 ||
      preference.max_price_per_kg !== null ||
      preference.min_weight_kg !== null);

  const [smartMode, setSmartMode] = useState(hasPrefs);
  const [selectedSpecies, setSelectedSpecies] = useState<string[]>([]);
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("fresh");
  const [orderItem, setOrderItem] = useState<CatchWithSeller | null>(null);

  function toggleSpecies(s: string) {
    setSelectedSpecies((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  }

  const filtered = useMemo(() => {
    let list = [...catches];

    // Умный режим: применяем сохранённые предпочтения
    if (smartMode && preference) {
      list = list.filter((c) => {
        const speciesOk =
          preference.species.length === 0 ||
          preference.species.includes(c.species);
        const priceOk =
          preference.max_price_per_kg == null ||
          c.price_per_kg <= preference.max_price_per_kg;
        const weightOk =
          preference.min_weight_kg == null ||
          c.weight_kg >= preference.min_weight_kg;
        return speciesOk && priceOk && weightOk;
      });
    }

    // Ручные фильтры поверх
    if (selectedSpecies.length > 0) {
      list = list.filter((c) => selectedSpecies.includes(c.species));
    }
    if (maxPrice) {
      list = list.filter((c) => c.price_per_kg <= Number(maxPrice));
    }

    switch (sortBy) {
      case "cheap":
        list.sort((a, b) => a.price_per_kg - b.price_per_kg);
        break;
      case "heavy":
        list.sort((a, b) => b.weight_kg - a.weight_kg);
        break;
      default:
        list.sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
    }

    return list;
  }, [catches, smartMode, preference, selectedSpecies, maxPrice, sortBy]);

  return (
    <section className="space-y-4">
      {/* Панель фильтров */}
      <div className="glass-card space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Fish className="h-5 w-5 text-caspian-300" />
            Витрина улова
          </h2>

          {hasPrefs && (
            <button
              type="button"
              onClick={() => setSmartMode(!smartMode)}
              className={`ml-auto flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                smartMode
                  ? "border-coral-400/50 bg-coral-500/15 text-coral-300 shadow-glow-coral"
                  : "border-white/10 bg-white/5 text-white/50 hover:bg-white/10"
              }`}
            >
              <Sparkles className="h-4 w-4" />
              Моя рыба
            </button>
          )}
        </div>

        {/* Виды */}
        <div className="flex flex-wrap gap-2">
          {CASPIAN_SPECIES.map((s) => {
            const active = selectedSpecies.includes(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggleSpecies(s)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "border-caspian-400/60 bg-caspian-400/20 text-caspian-200"
                    : "border-white/10 bg-white/5 text-white/50 hover:bg-white/10"
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="number"
            min={0}
            step={50}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Цена до, ₸/кг"
            className="glass-input w-36 py-2 text-sm"
          />

          <div className="flex gap-1.5">
            {SORTS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setSortBy(key)}
                title={label}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                  sortBy === key
                    ? "border-caspian-400/50 bg-caspian-400/15 text-caspian-200"
                    : "border-white/10 bg-white/5 text-white/50 hover:bg-white/10"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{label}</span>
              </button>
            ))}
          </div>

          <p className="ml-auto text-sm text-white/40">
            Найдено: <span className="font-semibold text-white/70">{filtered.length}</span>
          </p>
        </div>
      </div>

      {/* Карточки */}
      {filtered.length === 0 ? (
        <div className="glass-card flex flex-col items-center p-12 text-center">
          <Fish className="h-12 w-12 text-caspian-300/40" />
          <p className="mt-4 font-semibold">Ничего не найдено</p>
          <p className="mt-1 text-sm text-white/45">
            {smartMode
              ? "Под ваши предпочтения пока нет улова — попробуйте отключить «Моя рыба» или подождите уведомления"
              : "Попробуйте смягчить фильтры"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <CatchCard key={c.id} item={c} onOrder={() => setOrderItem(c)} />
          ))}
        </div>
      )}

      {orderItem && (
        <OrderModal item={orderItem} onClose={() => setOrderItem(null)} />
      )}
    </section>
  );
}

function CatchCard({
  item,
  onOrder,
}: {
  item: CatchWithSeller;
  onOrder: () => void;
}) {
  return (
    <div className="glass-card overflow-hidden">
      {/* Фото или плейсхолдер */}
      <div className="relative h-40 bg-gradient-to-br from-deep-700 to-caspian-900">
        {item.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.photo_url}
            alt={item.species}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Fish className="h-12 w-12 text-white/15" />
          </div>
        )}
        {item.source_input === "voice" && (
          <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-xs text-white/80 backdrop-blur">
            <Mic className="h-3 w-3 text-coral-300" /> голосовой ввод
          </span>
        )}
        <span className="absolute bottom-3 right-3 rounded-full bg-black/50 px-2.5 py-1 text-xs text-white/80 backdrop-blur">
          {item.catch_date}
        </span>
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-lg font-bold">{item.species}</p>
            <p className="text-sm text-white/50">{item.weight_kg} кг доступно</p>
          </div>
          <p className="text-right text-xl font-bold text-caspian-300">
            {item.price_per_kg}&nbsp;₸
            <span className="block text-right text-xs font-normal text-white/40">
              за кг
            </span>
          </p>
        </div>

        {item.description && (
          <p className="mt-2 line-clamp-2 text-xs text-white/45">
            {item.description}
          </p>
        )}

        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
          <p className="truncate text-sm text-white/60">
            {item.seller?.company_name ?? "Рыбак CaspiFish"}
          </p>
          <span
            className="flex shrink-0 items-center gap-1 text-sm font-semibold text-emerald-300"
            title="Эко-рейтинг продавца"
          >
            <Leaf className="h-4 w-4" />
            {item.seller?.eco_rating?.toFixed(1) ?? "5.0"}
            <Star className="h-3.5 w-3.5 fill-current" />
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link
            href={`/dashboard/buyer/recipes?species=${encodeURIComponent(item.species)}`}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-coral-400/30 bg-coral-500/10 px-3 py-2 text-xs font-semibold text-coral-300 transition hover:bg-coral-500/20"
          >
            <ChefHat className="h-4 w-4" />
            Рецепты
          </Link>
          <Link
            href={`/trace/${item.id}`}
            target="_blank"
            className="flex items-center justify-center gap-1.5 rounded-xl border border-caspian-400/30 bg-caspian-400/10 px-3 py-2 text-xs font-semibold text-caspian-300 transition hover:bg-caspian-400/20"
          >
            <QrCode className="h-4 w-4" />
            Паспорт
          </Link>
          {item.seller?.whatsapp_phone && (
            <a
              href={waLink(item.seller.whatsapp_phone, item)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-400/20"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </a>
          )}
          <button
            type="button"
            onClick={onOrder}
            className={`flex items-center justify-center gap-1.5 rounded-xl bg-coral-gradient px-3 py-2 text-xs font-bold text-white shadow-glow-coral transition hover:brightness-110 ${
              item.seller?.whatsapp_phone ? "" : "col-span-2"
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            Заказать
          </button>
        </div>
      </div>
    </div>
  );
}

function OrderModal({
  item,
  onClose,
}: {
  item: CatchWithSeller;
  onClose: () => void;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  // Партия продаётся только целиком
  const total = Math.round(item.weight_kg * item.price_per_kg);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/order/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ catchId: item.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Не удалось оформить заказ");

      toast.success("Заказ отправлен продавцу! Следите за статусом в «Моих заказах»");
      onClose();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Что-то пошло не так");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-deep-950/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="glass-card w-full max-w-sm p-6 !translate-y-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-xl font-bold">Заказ: {item.species}</h3>
            <p className="mt-0.5 text-sm text-white/50">
              {item.seller?.company_name ?? "Рыбак CaspiFish"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/40 transition hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <p className="rounded-xl border border-caspian-400/25 bg-caspian-400/10 px-4 py-3 text-sm text-white/70">
            Партия продаётся <b className="text-caspian-300">целиком</b> — вы
            покупаете весь объём улова.
          </p>

          <div className="glass space-y-2 rounded-xl px-4 py-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-white/55">Объём партии</span>
              <span className="font-semibold">{item.weight_kg} кг</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-white/55">Цена за кг</span>
              <span className="font-semibold">
                {item.price_per_kg.toLocaleString("ru-RU")} ₸
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-white/10 pt-2">
              <span className="text-white/55">Итого</span>
              <span className="text-xl font-bold text-caspian-300">
                {total.toLocaleString("ru-RU")} ₸
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-coral flex w-full items-center justify-center gap-2 disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" /> Отправляем...
              </>
            ) : (
              <>
                <ShoppingCart className="h-5 w-5" /> Купить партию за{" "}
                {total.toLocaleString("ru-RU")} ₸
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
