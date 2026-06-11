"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  Mic,
  MicOff,
  Sparkles,
  Loader2,
  Camera,
  Send,
  X,
} from "lucide-react";
import { createSupabaseBrowser } from "@/lib/supabase";
import { CASPIAN_SPECIES } from "@/lib/constants";
import type { FishingZone, Seller } from "@/types/db";

interface ParsedCatch {
  species: string | null;
  weight_kg: number | null;
  price_per_kg: number | null;
  description: string | null;
}

export default function CatchForm({
  seller,
  zones,
}: {
  seller: Seller;
  zones: FishingZone[];
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Поля формы
  const [species, setSpecies] = useState("");
  const [weight, setWeight] = useState("");
  const [price, setPrice] = useState("");
  const [catchDate, setCatchDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [zoneId, setZoneId] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);

  // Голосовой ввод
  const [listening, setListening] = useState(false);
  const [voiceText, setVoiceText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [usedVoice, setUsedVoice] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const speechSupported =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  function startListening() {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) {
      toast.error("Браузер не поддерживает распознавание речи — используйте Chrome");
      return;
    }
    const recognition = new Ctor();
    recognition.lang = "ru-RU";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = Array.from(
        { length: event.results.length },
        (_, i) => event.results[i][0].transcript
      ).join(" ");
      setVoiceText((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = (event) => {
      setListening(false);
      if (event.error === "not-allowed") {
        toast.error("Разрешите доступ к микрофону");
      } else if (event.error !== "aborted") {
        toast.error("Не удалось распознать речь, попробуйте ещё раз");
      }
    };
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  async function parseVoiceText() {
    if (voiceText.trim().length < 3) {
      toast.error("Сначала продиктуйте или напишите описание улова");
      return;
    }
    setParsing(true);
    try {
      const res = await fetch("/api/catch/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: voiceText }),
      });
      const data = (await res.json()) as ParsedCatch & { error?: string };
      if (!res.ok) throw new Error(data.error || "Ошибка разбора");

      if (data.species) setSpecies(data.species);
      if (data.weight_kg) setWeight(String(data.weight_kg));
      if (data.price_per_kg) setPrice(String(data.price_per_kg));
      if (data.description) setDescription(data.description);
      setUsedVoice(true);

      const filled = [data.species, data.weight_kg, data.price_per_kg].filter(
        Boolean
      ).length;
      if (filled === 3) {
        toast.success("AI заполнил форму — проверьте и публикуйте!");
      } else {
        toast.success("Часть полей заполнена — дозаполните остальное");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Ошибка разбора");
    } finally {
      setParsing(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!species || !weight || !price) {
      toast.error("Заполните вид, вес и цену");
      return;
    }
    setSubmitting(true);

    try {
      // Фото — опционально
      let photoUrl: string | null = null;
      if (photo) {
        const supabase = createSupabaseBrowser();
        const ext = photo.name.split(".").pop() || "jpg";
        const path = `${seller.id}/${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("catches")
          .upload(path, photo, { upsert: true });
        if (uploadError) throw uploadError;
        photoUrl = supabase.storage.from("catches").getPublicUrl(path).data
          .publicUrl;
      }

      const res = await fetch("/api/catch/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          species,
          weight_kg: Number(weight),
          price_per_kg: Number(price),
          catch_date: catchDate,
          zone_id: zoneId || null,
          description: description || null,
          photo_url: photoUrl,
          source_input: usedVoice ? "voice" : "manual",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Не удалось сохранить");

      toast.success(
        data.notified > 0
          ? `Улов опубликован! Уведомлено покупателей: ${data.notified}`
          : "Улов опубликован!"
      );
      router.push("/dashboard/fisherman");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Что-то пошло не так");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Голосовой ввод */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2">
          <Mic className="h-5 w-5 text-coral-300" />
          <h2 className="font-bold">Голосовой ввод</h2>
        </div>
        <p className="mt-1 text-sm text-white/45">
          Скажите, например: «Поймал сегодня судака сто пятьдесят килограмм,
          отдам по тысяче двести за кило, рыба крупная»
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={listening ? stopListening : startListening}
            disabled={!speechSupported}
            className={`flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold transition ${
              listening
                ? "animate-pulse bg-coral-gradient text-white shadow-glow-coral"
                : "glass text-white hover:bg-white/20"
            } disabled:opacity-50`}
          >
            {listening ? (
              <>
                <MicOff className="h-5 w-5" /> Стоп
              </>
            ) : (
              <>
                <Mic className="h-5 w-5" /> Диктовать
              </>
            )}
          </button>

          <button
            type="button"
            onClick={parseVoiceText}
            disabled={parsing || voiceText.trim().length < 3}
            className="btn-coral flex flex-1 items-center justify-center gap-2 disabled:opacity-50"
          >
            {parsing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" /> AI разбирает...
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" /> Заполнить форму с помощью AI
              </>
            )}
          </button>
        </div>

        <textarea
          value={voiceText}
          onChange={(e) => setVoiceText(e.target.value)}
          placeholder={
            speechSupported
              ? "Текст диктовки появится здесь (можно править или написать руками)"
              : "Распознавание речи доступно в Chrome — напишите описание улова текстом"
          }
          rows={3}
          className="glass-input mt-3 w-full resize-none"
        />
      </div>

      {/* Форма */}
      <form onSubmit={handleSubmit} className="glass-card space-y-4 p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm text-white/55">Вид рыбы *</label>
            <select
              required
              value={species}
              onChange={(e) => setSpecies(e.target.value)}
              className="glass-input w-full appearance-none [&>option]:bg-deep-800"
            >
              <option value="" disabled>
                Выберите вид
              </option>
              {CASPIAN_SPECIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-white/55">Дата улова *</label>
            <input
              type="date"
              required
              value={catchDate}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setCatchDate(e.target.value)}
              className="glass-input w-full [color-scheme:dark]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-white/55">Вес, кг *</label>
            <input
              type="number"
              required
              min={0.1}
              step={0.1}
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="150"
              className="glass-input w-full"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-white/55">Цена, ₸/кг *</label>
            <input
              type="number"
              required
              min={0}
              step={10}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="1200"
              className="glass-input w-full"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm text-white/55">Зона лова</label>
          <select
            value={zoneId}
            onChange={(e) => setZoneId(e.target.value)}
            className="glass-input w-full appearance-none [&>option]:bg-deep-800"
          >
            <option value="">Не указывать</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-sm text-white/55">Описание</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Крупная, охлаждённая, выловлена утром"
            rows={2}
            className="glass-input w-full resize-none"
          />
        </div>

        {/* Фото */}
        <div>
          <label className="mb-1.5 block text-sm text-white/55">Фото улова</label>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
          />
          {photo ? (
            <div className="glass flex items-center justify-between rounded-xl px-4 py-3">
              <span className="truncate text-sm">{photo.name}</span>
              <button
                type="button"
                onClick={() => {
                  setPhoto(null);
                  if (fileRef.current) fileRef.current.value = "";
                }}
                className="text-white/40 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="glass flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm text-white/55 transition hover:bg-white/15"
            >
              <Camera className="h-4 w-4" />
              Прикрепить фото (необязательно)
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-coral flex w-full items-center justify-center gap-2 disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" /> Публикуем...
            </>
          ) : (
            <>
              <Send className="h-5 w-5" /> Опубликовать улов
            </>
          )}
        </button>
      </form>
    </div>
  );
}
