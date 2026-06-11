import Link from "next/link";
import {
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  XCircle,
  ShieldCheck,
} from "lucide-react";
import { requireProfile } from "@/lib/auth";
import type { Seller } from "@/types/db";
import { approveLicense, rejectLicense } from "./actions";

export const metadata = {
  title: "Проверка лицензий — CaspiFish",
};

export default async function InspectorLicensesPage() {
  const { supabase } = await requireProfile("inspector");

  const { data } = await supabase
    .from("sellers")
    .select("*")
    .in("license_status", ["pending", "ai_approved"])
    .not("license_image_url", "is", null)
    .order("created_at", { ascending: true });

  const queue = (data as Seller[]) ?? [];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <Link
        href="/dashboard/inspector"
        className="flex w-fit items-center gap-2 text-sm text-white/50 transition hover:text-white/80"
      >
        <ArrowLeft className="h-4 w-4" />
        К дашборду
      </Link>

      <div>
        <h1 className="text-3xl font-bold">Проверка лицензий</h1>
        <p className="mt-1 text-white/50">
          AI уже сделал предпроверку — за вами финальное решение
        </p>
      </div>

      {queue.length === 0 ? (
        <div className="glass-card flex flex-col items-center p-12 text-center">
          <ShieldCheck className="h-12 w-12 text-caspian-300/50" />
          <p className="mt-4 font-semibold">Очередь пуста</p>
          <p className="mt-1 text-sm text-white/45">
            Новые заявки появятся здесь, как только рыбаки загрузят лицензии
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {queue.map((seller) => (
            <LicenseReviewCard key={seller.id} seller={seller} />
          ))}
        </div>
      )}
    </div>
  );
}

function LicenseReviewCard({ seller }: { seller: Seller }) {
  const result = seller.ai_check_result;

  return (
    <div className="glass-card overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-2">
        {/* Фото документа */}
        <div className="bg-black/30 p-4">
          {seller.license_image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={seller.license_image_url}
              alt={`Лицензия — ${seller.company_name ?? seller.id}`}
              className="h-full max-h-96 w-full rounded-xl object-contain"
            />
          ) : (
            <div className="flex h-48 items-center justify-center text-white/40">
              Фото не загружено
            </div>
          )}
        </div>

        {/* Данные + решение */}
        <div className="flex flex-col p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">
                {seller.company_name || result?.full_name || "Без названия"}
              </h2>
              <p className="text-sm text-white/45">{seller.region}</p>
            </div>
            {result && (
              <span
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  result.valid
                    ? "border-caspian-400/30 bg-caspian-400/15 text-caspian-300"
                    : "border-coral-500/30 bg-coral-500/15 text-coral-300"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                AI: {result.valid ? "одобрено" : "отклонено"} ·{" "}
                {(result.confidence * 100).toFixed(0)}%
              </span>
            )}
          </div>

          {result ? (
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-white/40">Номер</dt>
                <dd className="font-medium">{result.license_number || "—"}</dd>
              </div>
              <div>
                <dt className="text-white/40">Владелец</dt>
                <dd className="font-medium">{result.full_name || "—"}</dd>
              </div>
              <div>
                <dt className="text-white/40">Действует до</dt>
                <dd className="font-medium">{result.expires_at || "—"}</dd>
              </div>
              <div>
                <dt className="text-white/40">Квота</dt>
                <dd className="font-medium">
                  {result.quota_kg ? `${result.quota_kg} кг` : "—"}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-4 text-sm text-white/45">
              AI-проверка ещё не выполнялась
            </p>
          )}

          {result && result.issues.length > 0 && (
            <div className="mt-4 rounded-xl border border-yellow-400/25 bg-yellow-400/10 p-3">
              <p className="text-xs font-semibold text-yellow-300">
                Замечания AI:
              </p>
              <ul className="mt-1 list-inside list-disc text-xs text-white/65">
                {result.issues.map((issue, i) => (
                  <li key={i}>{issue}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Решение инспектора */}
          <div className="mt-auto flex gap-3 pt-6">
            <form action={approveLicense.bind(null, seller.id)} className="flex-1">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500/80 px-4 py-3 font-semibold text-white transition hover:bg-emerald-500"
              >
                <CheckCircle2 className="h-5 w-5" />
                Одобрить
              </button>
            </form>
            <form action={rejectLicense.bind(null, seller.id)} className="flex-1">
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
      </div>
    </div>
  );
}
