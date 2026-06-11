import { createBrowserClient, createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { cookies } from "next/headers";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * Браузерный клиент — для client components ("use client").
 */
export function createSupabaseBrowser() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

/**
 * Серверный клиент — для server components, route handlers и server actions.
 * cookie store передаётся снаружи, чтобы этот модуль можно было
 * импортировать и в клиентском коде:
 *
 *   import { cookies } from "next/headers";
 *   const supabase = createSupabaseServer(cookies());
 */
export function createSupabaseServer(cookieStore: ReturnType<typeof cookies>) {
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Вызов из server component — middleware обновит сессию сам.
        }
      },
    },
  });
}

/**
 * Админ-клиент с service-role ключом — ТОЛЬКО на сервере
 * (боты, вебхуки, AI-проверки, обход RLS).
 */
export function createSupabaseAdmin(): SupabaseClient {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY не задан (нужен только на сервере)");
  }
  return createClient(SUPABASE_URL, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
