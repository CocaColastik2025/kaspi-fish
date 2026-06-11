import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireProfile, ensureSeller } from "@/lib/auth";
import LicenseUpload from "./LicenseUpload";

export const metadata = {
  title: "Лицензия — CaspiFish",
};

export default async function LicensePage() {
  const { profile } = await requireProfile("fisherman");
  const seller = await ensureSeller(profile);

  if (!seller) {
    return (
      <p className="text-white/60">
        Не удалось получить профиль продавца. Обновите страницу.
      </p>
    );
  }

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
        <h1 className="text-3xl font-bold">Лицензия на рыболовство</h1>
        <p className="mt-1 text-white/50">
          Загрузите фото — AI проверит документ за секунды, инспектор даст
          финальное одобрение
        </p>
      </div>

      <LicenseUpload seller={seller} />
    </div>
  );
}
