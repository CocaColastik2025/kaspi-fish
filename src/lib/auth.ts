import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase";
import type { Profile, Role, Seller } from "@/types/db";

/**
 * Серверные хелперы аутентификации (только server components / route handlers).
 */

export async function getUserProfile() {
  const supabase = createSupabaseServer(cookies());
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, profile: null as Profile | null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>();

  return { supabase, user, profile };
}

/**
 * Требует авторизации и (опционально) конкретной роли.
 * Не та роль — отправляем на родной дашборд.
 */
export async function requireProfile(role?: Role) {
  const { supabase, user, profile } = await getUserProfile();

  if (!user || !profile) {
    redirect("/auth");
  }
  if (role && profile.role !== role) {
    redirect(`/dashboard/${profile.role}`);
  }

  return { supabase, user, profile };
}

/**
 * Для рыбака: гарантирует наличие строки в sellers (создаёт при первом входе).
 */
export async function ensureSeller(profile: Profile): Promise<Seller | null> {
  const supabase = createSupabaseServer(cookies());

  const { data: existing } = await supabase
    .from("sellers")
    .select("*")
    .eq("profile_id", profile.id)
    .maybeSingle<Seller>();

  if (existing) return existing;

  const { data: created } = await supabase
    .from("sellers")
    .insert({
      profile_id: profile.id,
      company_name: profile.full_name,
      whatsapp_phone: profile.phone,
    })
    .select("*")
    .single<Seller>();

  return created;
}
