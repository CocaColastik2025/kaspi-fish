"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase";
import type { Seller } from "@/types/db";

/** Уведомление рыбаку о решении (admin: RLS не разрешает insert чужих уведомлений). */
async function notifySeller(seller: Seller, approved: boolean) {
  try {
    const admin = createSupabaseAdmin();
    await admin.from("notifications").insert({
      profile_id: seller.profile_id,
      type: "license",
      title: approved ? "Лицензия одобрена! 🎉" : "Лицензия отклонена",
      body: approved
        ? "Инспектор подтвердил вашу лицензию. Теперь вы можете публиковать улов."
        : "Инспектор отклонил документ. Загрузите корректное фото лицензии.",
      payload: { seller_id: seller.id },
    });
  } catch {
    // уведомление некритично
  }
}

export async function approveLicense(sellerId: string) {
  const { supabase, profile } = await requireProfile("inspector");

  const { data: seller } = await supabase
    .from("sellers")
    .update({
      license_status: "approved",
      verified_by: profile.id,
      verified_at: new Date().toISOString(),
    })
    .eq("id", sellerId)
    .select("*")
    .single<Seller>();

  if (seller) await notifySeller(seller, true);

  revalidatePath("/dashboard/inspector/licenses");
  revalidatePath("/dashboard/inspector");
}

export async function rejectLicense(sellerId: string) {
  const { supabase, profile } = await requireProfile("inspector");

  const { data: seller } = await supabase
    .from("sellers")
    .update({
      license_status: "rejected",
      verified_by: profile.id,
      verified_at: new Date().toISOString(),
    })
    .eq("id", sellerId)
    .select("*")
    .single<Seller>();

  if (seller) await notifySeller(seller, false);

  revalidatePath("/dashboard/inspector/licenses");
  revalidatePath("/dashboard/inspector");
}
