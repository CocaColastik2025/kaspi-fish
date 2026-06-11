"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Loader2, Save, Send, MessageCircle } from "lucide-react";
import { createSupabaseBrowser } from "@/lib/supabase";
import { CASPIAN_SPECIES } from "@/lib/constants";
import type { BuyerPreference, Profile } from "@/types/db";

export default function PreferencesForm({
  profile,
  preference,
}: {
  profile: Profile;
  preference: BuyerPreference | null;
}) {
  const router = useRouter();

  const [species, setSpecies] = useState<string[]>(preference?.species ?? []);
  const [maxPrice, setMaxPrice] = useState(
    preference?.max_price_per_kg?.toString() ?? ""
  );
  const [minWeight, setMinWeight] = useState(
    preference?.min_weight_kg?.toString() ?? ""
  );
  const [notifyTelegram, setNotifyTelegram] = useState(
    preference?.notify_telegram ?? false
  );
  const [notifyWhatsapp, setNotifyWhatsapp] = useState(
    preference?.notify_whatsapp ?? false
  );
  const [telegramChatId, setTelegramChatId] = useState(
    profile.telegram_chat_id ?? ""
  );
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [saving, setSaving] = useState(false);

  function toggleSpecies(s: string) {
    setSpecies((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();

    if (notifyTelegram && !telegramChatId.trim()) {
      toast.error("Для Telegram-уведомлений укажите свой Chat ID");
      return;
    }
    if (notifyWhatsapp && !phone.trim()) {
      toast.error("Для WhatsApp-уведомлений укажите номер телефона");
      return;
    }

    setSaving(true);
    const supabase = createSupabaseBrowser();

    try {
      // Предпочтения
      const { error: prefError } = await supabase
        .from("buyer_preferences")
        .upsert(
          {
            profile_id: profile.id,
            species,
            max_price_per_kg: maxPrice ? Number(maxPrice) : null,
            min_weight_kg: minWeight ? Number(minWeight) : null,
            notify_telegram: notifyTelegram,
            notify_whatsapp: notifyWhatsapp,
          },
          { onConflict: "profile_id" }
        );
      if (prefError) throw prefError;

      // Контакты для уведомлений — в профиле
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          telegram_chat_id: telegramChatId.trim() || null,
          phone: phone.trim() || null,
        })
        .eq("id", profile.id);
      if (profileError) throw profileError;

      toast.success("Предпочтения сохранены!");
      router.push("/dashboard/buyer");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не удалось сохранить");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Виды рыбы */}
      <div className="glass-card p-6">
        <h2 className="font-bold">Какая рыба интересует?</h2>
        <p className="mt-1 text-sm text-white/45">
          Ничего не выбрано — показываем и присылаем всё
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {CASPIAN_SPECIES.map((s) => {
            const active = species.includes(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggleSpecies(s)}
                className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                  active
                    ? "border-caspian-400/60 bg-caspian-400/20 text-caspian-200 shadow-glow-caspian"
                    : "border-white/10 bg-white/5 text-white/50 hover:bg-white/10"
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>
      </div>

      {/* Цена и вес */}
      <div className="glass-card grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm text-white/55">
            Максимальная цена, ₸/кг
          </label>
          <input
            type="number"
            min={0}
            step={50}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Без ограничения"
            className="glass-input w-full"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm text-white/55">
            Минимальная партия, кг
          </label>
          <input
            type="number"
            min={0}
            step={5}
            value={minWeight}
            onChange={(e) => setMinWeight(e.target.value)}
            placeholder="Любая"
            className="glass-input w-full"
          />
        </div>
      </div>

      {/* Уведомления */}
      <div className="glass-card space-y-5 p-6">
        <h2 className="font-bold">Мгновенные уведомления о подходящем улове</h2>

        {/* Telegram */}
        <div className="space-y-3">
          <ToggleRow
            icon={<Send className="h-5 w-5 text-caspian-300" />}
            label="Telegram"
            checked={notifyTelegram}
            onChange={setNotifyTelegram}
          />
          {notifyTelegram && (
            <div>
              <input
                type="text"
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                placeholder="Ваш Telegram Chat ID, например 123456789"
                className="glass-input w-full"
              />
              <p className="mt-1.5 text-xs text-white/40">
                Узнать свой ID: напишите боту{" "}
                <span className="text-caspian-300">@userinfobot</span> в
                Telegram — он ответит числом
              </p>
            </div>
          )}
        </div>

        {/* WhatsApp */}
        <div className="space-y-3">
          <ToggleRow
            icon={<MessageCircle className="h-5 w-5 text-emerald-300" />}
            label="WhatsApp"
            checked={notifyWhatsapp}
            onChange={setNotifyWhatsapp}
          />
          {notifyWhatsapp && (
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+7 700 000 00 00"
              className="glass-input w-full"
            />
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="btn-coral flex w-full items-center justify-center gap-2 disabled:opacity-60"
      >
        {saving ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" /> Сохраняем...
          </>
        ) : (
          <>
            <Save className="h-5 w-5" /> Сохранить предпочтения
          </>
        )}
      </button>
    </form>
  );
}

function ToggleRow({
  icon,
  label,
  checked,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between"
    >
      <span className="flex items-center gap-3 font-medium">
        {icon}
        {label}
      </span>
      <span
        className={`relative h-6 w-11 rounded-full transition ${
          checked ? "bg-caspian-400" : "bg-white/15"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
            checked ? "left-[22px]" : "left-0.5"
          }`}
        />
      </span>
    </button>
  );
}
