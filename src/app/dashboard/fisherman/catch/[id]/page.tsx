import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { ArrowLeft, ExternalLink, Printer, QrCode } from "lucide-react";
import { requireProfile, ensureSeller } from "@/lib/auth";
import type { Catch } from "@/types/db";

export const metadata = {
  title: "QR партии — CaspiFish",
};

export default async function CatchQrPage({
  params,
}: {
  params: { id: string };
}) {
  const { supabase, profile } = await requireProfile("fisherman");
  const seller = await ensureSeller(profile);
  if (!seller) notFound();

  const { data: item } = await supabase
    .from("catches")
    .select("*")
    .eq("id", params.id)
    .eq("seller_id", seller.id) // только свои партии
    .maybeSingle<Catch>();

  if (!item) notFound();

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const traceUrl = `${appUrl}/trace/${item.id}`;

  // QR генерируется на сервере — на клиент уходит готовый data-URL
  const qrDataUrl = await QRCode.toDataURL(traceUrl, {
    width: 480,
    margin: 1,
    color: { dark: "#061730", light: "#ffffff" },
  });

  return (
    <div className="mx-auto max-w-lg space-y-6 animate-fade-in-up">
      <Link
        href="/dashboard/fisherman"
        className="flex w-fit items-center gap-2 text-sm text-white/50 transition hover:text-white/80"
      >
        <ArrowLeft className="h-4 w-4" />
        К дашборду
      </Link>

      <div>
        <h1 className="flex items-center gap-2 text-3xl font-bold">
          <QrCode className="h-7 w-7 text-caspian-300" />
          QR-паспорт партии
        </h1>
        <p className="mt-1 text-white/50">
          {item.species}, {item.weight_kg} кг · улов {item.catch_date}
        </p>
      </div>

      {/* QR */}
      <div className="glass-card p-6 text-center">
        <div className="mx-auto w-fit rounded-3xl bg-white p-5 shadow-glow-caspian">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrDataUrl}
            alt={`QR-код партии ${item.species}`}
            className="h-64 w-64"
          />
        </div>
        <p className="mt-4 flex items-center justify-center gap-2 text-sm text-white/55">
          <Printer className="h-4 w-4" />
          Распечатайте и прикрепите к упаковке партии
        </p>
        <p className="mt-1 text-xs text-white/35">
          Покупатель сканирует код и видит происхождение рыбы, вашу лицензию и
          эко-рейтинг
        </p>
      </div>

      <a
        href={traceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-glass flex w-full items-center justify-center gap-2"
      >
        <ExternalLink className="h-4 w-4" />
        Открыть публичную страницу партии
      </a>
    </div>
  );
}
