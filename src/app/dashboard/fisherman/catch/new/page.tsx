import Link from "next/link";
import { ArrowLeft, FileX2 } from "lucide-react";
import { requireProfile, ensureSeller } from "@/lib/auth";
import type { FishingZone } from "@/types/db";
import CatchForm from "./CatchForm";

export const metadata = {
  title: "Новый улов — CaspiFish",
};

export default async function NewCatchPage() {
  const { supabase, profile } = await requireProfile("fisherman");
  const seller = await ensureSeller(profile);

  if (!seller) {
    return (
      <p className="text-white/60">
        Не удалось получить профиль продавца. Обновите страницу.
      </p>
    );
  }

  // Без подтверждённой лицензии улов публиковать нельзя
  if (seller.license_status !== "approved") {
    return (
      <div className="mx-auto max-w-xl animate-fade-in-up">
        <div className="glass-card flex flex-col items-center p-10 text-center">
          <FileX2 className="h-12 w-12 text-coral-300/70" />
          <h1 className="mt-4 text-xl font-bold">Нужна подтверждённая лицензия</h1>
          <p className="mt-2 text-sm text-white/50">
            Публиковать улов могут только продавцы с лицензией, одобренной
            инспектором. Загрузите документ — AI проверит его за секунды.
          </p>
          <Link href="/dashboard/fisherman/license" className="btn-coral mt-6">
            К загрузке лицензии
          </Link>
        </div>
      </div>
    );
  }

  const { data: zones } = await supabase
    .from("fishing_zones")
    .select("*")
    .order("name");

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
        <h1 className="text-3xl font-bold">Новый улов</h1>
        <p className="mt-1 text-white/50">
          Заполните вручную или продиктуйте — AI разложит всё по полям, а
          покупатели сразу получат уведомления
        </p>
      </div>

      <CatchForm seller={seller} zones={(zones as FishingZone[]) ?? []} />
    </div>
  );
}
