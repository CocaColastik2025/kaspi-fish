import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import type { BuyerPreference } from "@/types/db";
import PreferencesForm from "./PreferencesForm";

export const metadata = {
  title: "Мои предпочтения — CaspiFish",
};

export default async function PreferencesPage() {
  const { supabase, profile } = await requireProfile("buyer");

  const { data: preference } = await supabase
    .from("buyer_preferences")
    .select("*")
    .eq("profile_id", profile.id)
    .maybeSingle<BuyerPreference>();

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
        <h1 className="text-3xl font-bold">Умный фильтр</h1>
        <p className="mt-1 text-white/50">
          Настройте предпочтения — витрина подстроится, а о подходящем улове мы
          сообщим в Telegram или WhatsApp в момент публикации
        </p>
      </div>

      <PreferencesForm profile={profile} preference={preference} />
    </div>
  );
}
