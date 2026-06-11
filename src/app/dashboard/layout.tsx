import Link from "next/link";
import { Fish } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { ROLE_LABELS } from "@/types/db";
import SignOutButton from "@/components/SignOutButton";
import NotificationsBell from "@/components/NotificationsBell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireProfile();

  return (
    <div className="relative min-h-screen overflow-hidden bg-sea-gradient">
      {/* Декоративные блобы */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-32 -left-24 h-96 w-96 rounded-full bg-caspian-400/15 blur-3xl" />
        <div className="absolute bottom-0 -right-32 h-[26rem] w-[26rem] rounded-full bg-coral-500/10 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Шапка */}
        <header className="glass flex items-center justify-between rounded-2xl px-5 py-3">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
              <Fish className="h-5 w-5 text-caspian-300" />
            </div>
            <div>
              <span className="font-display font-bold tracking-tight">
                Caspi<span className="text-caspian-300">Fish</span>
              </span>
              <p className="text-[11px] uppercase tracking-[0.18em] text-white/40">
                {ROLE_LABELS[profile.role]}
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <NotificationsBell userId={profile.id} role={profile.role} />
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">{profile.full_name || "Без имени"}</p>
              <p className="text-xs text-white/40">{profile.phone}</p>
            </div>
            <SignOutButton />
          </div>
        </header>

        <div className="ornament-divider mt-3 opacity-40" />

        <main className="mt-4 pb-12">{children}</main>
      </div>
    </div>
  );
}
