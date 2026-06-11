"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Bell, CheckCheck } from "lucide-react";
import { createSupabaseBrowser } from "@/lib/supabase";
import type { AppNotification, Role } from "@/types/db";

const POLL_MS = 15_000;

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60_000);
  if (min < 1) return "только что";
  if (min < 60) return `${min} мин назад`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} ч назад`;
  return new Date(iso).toLocaleDateString("ru-RU");
}

export default function NotificationsBell({
  userId,
  role,
}: {
  userId: string;
  role: Role;
}) {
  const router = useRouter();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [open, setOpen] = useState(false);
  const knownIds = useRef<Set<string> | null>(null);

  const load = useCallback(async () => {
    const supabase = createSupabaseBrowser();
    let query = supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);

    // Инспектор видит и broadcast-алерты (profile_id is null)
    query =
      role === "inspector"
        ? query.or(`profile_id.eq.${userId},profile_id.is.null`)
        : query.eq("profile_id", userId);

    const { data } = await query;
    const list = (data as AppNotification[]) ?? [];

    // Тост о новых уведомлениях (кроме самой первой загрузки)
    if (knownIds.current) {
      const fresh = list.filter(
        (n) => !n.is_read && !knownIds.current!.has(n.id)
      );
      if (fresh.length > 0) {
        toast(fresh[0].title, { icon: "🔔" });
        router.refresh(); // обновить бейджи/списки на текущей странице
      }
    }
    knownIds.current = new Set(list.map((n) => n.id));
    setItems(list);
  }, [userId, role, router]);

  useEffect(() => {
    void load();
    const interval = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(interval);
  }, [load]);

  const unread = items.filter((n) => !n.is_read);

  async function markAllRead() {
    if (unread.length === 0) return;
    const supabase = createSupabaseBrowser();
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .in(
        "id",
        unread.map((n) => n.id)
      );
    void load();
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="glass relative flex h-10 w-10 items-center justify-center rounded-xl text-white/70 transition hover:bg-white/15 hover:text-white"
        title="Уведомления"
      >
        <Bell className="h-5 w-5" />
        {unread.length > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-coral-500 px-1 text-[11px] font-bold text-white shadow-glow-coral">
            {unread.length > 9 ? "9+" : unread.length}
          </span>
        )}
      </button>

      {open && (
        <>
          {/* клик мимо — закрыть */}
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-white/15 bg-deep-800/95 shadow-glass backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <p className="font-bold">Уведомления</p>
              {unread.length > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="flex items-center gap-1 text-xs font-semibold text-caspian-300 transition hover:text-caspian-200"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Прочитано
                </button>
              )}
            </div>

            <div className="max-h-96 overflow-y-auto">
              {items.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-white/40">
                  Пока тихо — уведомления появятся здесь
                </p>
              ) : (
                <ul className="divide-y divide-white/5">
                  {items.map((n) => (
                    <li
                      key={n.id}
                      className={`px-4 py-3 ${n.is_read ? "opacity-50" : ""}`}
                    >
                      <div className="flex items-start gap-2">
                        {!n.is_read && (
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-coral-400" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold leading-snug">
                            {n.title}
                          </p>
                          {n.body && (
                            <p className="mt-0.5 text-xs leading-snug text-white/55">
                              {n.body}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] text-white/30">
                            {timeAgo(n.created_at)}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
