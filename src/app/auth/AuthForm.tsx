"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import {
  Fish,
  ShieldCheck,
  ShoppingBag,
  Mail,
  Lock,
  User,
  Phone,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { createSupabaseBrowser } from "@/lib/supabase";
import { DICT, type Lang } from "@/lib/dictionaries";
import type { Role } from "@/types/db";

const ROLE_ICONS: Record<Role, typeof Fish> = {
  fisherman: Fish,
  inspector: ShieldCheck,
  buyer: ShoppingBag,
};

const ROLES: Role[] = ["fisherman", "inspector", "buyer"];

function isRole(value: string | null): value is Role {
  return value === "fisherman" || value === "inspector" || value === "buyer";
}

export default function AuthForm({ lang = "ru" }: { lang?: Lang }) {
  const t = DICT[lang].auth;
  const tc = DICT[lang].common;
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role");

  const [mode, setMode] = useState<"login" | "register">(
    isRole(roleParam) ? "register" : "login"
  );
  const [role, setRole] = useState<Role>(isRole(roleParam) ? roleParam : "buyer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createSupabaseBrowser();

    try {
      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { role, full_name: fullName, phone },
          },
        });
        if (error) throw error;

        if (data.session) {
          toast.success(t.toastWelcome);
          router.push("/dashboard");
          router.refresh();
        } else {
          // Включено подтверждение email в Supabase
          toast.success(t.toastEmail);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        toast.success(t.toastBack);
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error";
      toast.error(
        message.includes("Invalid login credentials") ? t.toastBadCreds : message
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass-card relative z-10 w-full max-w-md p-8 animate-fade-in-up">
      <Link
        href="/"
        className="mb-6 flex items-center gap-2 text-sm text-white/50 transition hover:text-white/80"
      >
        <ArrowLeft className="h-4 w-4" />
        {tc.backHome}
      </Link>

      <div className="mb-8 text-center">
        <div className="glass mx-auto flex h-14 w-14 items-center justify-center rounded-2xl">
          <Fish className="h-7 w-7 text-caspian-300" />
        </div>
        <h1 className="mt-4 text-2xl font-bold">
          {mode === "login" ? t.titleLogin : t.titleRegister}
        </h1>
        <p className="mt-1 text-sm text-white/50">
          {mode === "login" ? t.subLogin : t.subRegister}
        </p>
      </div>

      {/* Переключатель режима */}
      <div className="glass mb-6 grid grid-cols-2 rounded-xl p-1">
        {(["login", "register"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-lg py-2 text-sm font-semibold transition-all ${
              mode === m
                ? "bg-white/15 text-white shadow"
                : "text-white/50 hover:text-white/80"
            }`}
          >
            {m === "login" ? t.tabLogin : t.tabRegister}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "register" && (
          <>
            {/* Выбор роли */}
            <div className="grid grid-cols-3 gap-2">
              {ROLES.map((r) => {
                const Icon = ROLE_ICONS[r];
                const active = role === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-medium transition-all ${
                      active
                        ? "border-caspian-400/60 bg-caspian-400/15 text-caspian-200 shadow-glow-caspian"
                        : "border-white/10 bg-white/5 text-white/50 hover:bg-white/10"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    {t.roleLabels[r]}
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <User className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t.namePlaceholder}
                className="glass-input w-full pl-11"
              />
            </div>

            <div className="relative">
              <Phone className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+7 700 000 00 00"
                className="glass-input w-full pl-11"
              />
            </div>
          </>
        )}

        <div className="relative">
          <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@example.com"
            className="glass-input w-full pl-11"
          />
        </div>

        <div className="relative">
          <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t.passwordPlaceholder}
            className="glass-input w-full pl-11"
          />
        </div>

        <button type="submit" disabled={loading} className="btn-coral w-full disabled:opacity-60">
          {loading ? (
            <Loader2 className="mx-auto h-5 w-5 animate-spin" />
          ) : mode === "login" ? (
            t.btnLogin
          ) : (
            t.btnRegister.replace("{role}", t.roleLabels[role].toLowerCase())
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-white/40">
        {mode === "login" ? t.noAccount : t.haveAccount}
        <button
          type="button"
          onClick={() => setMode(mode === "login" ? "register" : "login")}
          className="font-semibold text-caspian-300 hover:text-caspian-200"
        >
          {mode === "login" ? t.linkRegister : t.linkLogin}
        </button>
      </p>
    </div>
  );
}
