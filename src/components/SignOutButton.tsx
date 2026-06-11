"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import toast from "react-hot-toast";
import { createSupabaseBrowser } from "@/lib/supabase";

export default function SignOutButton() {
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createSupabaseBrowser();
    await supabase.auth.signOut();
    toast.success("Вы вышли из аккаунта");
    router.push("/");
    router.refresh();
  }

  return (
    <button
      onClick={handleSignOut}
      className="glass flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-white/70 transition hover:bg-white/15 hover:text-white"
      title="Выйти"
    >
      <LogOut className="h-4 w-4" />
      <span className="hidden sm:inline">Выйти</span>
    </button>
  );
}
