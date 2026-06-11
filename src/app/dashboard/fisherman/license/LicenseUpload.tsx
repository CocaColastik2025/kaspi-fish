"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  Upload,
  Loader2,
  Sparkles,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
} from "lucide-react";
import { createSupabaseBrowser } from "@/lib/supabase";
import type { LicenseCheckResult, Seller } from "@/types/db";

const MAX_FILE_MB = 4;

type Phase = "idle" | "uploading" | "checking";

export default function LicenseUpload({ seller }: { seller: Seller }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [preview, setPreview] = useState<string | null>(null);

  const result = seller.ai_check_result;
  const status = seller.license_status;

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Загрузите изображение (JPG, PNG, WebP)");
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      toast.error(`Файл больше ${MAX_FILE_MB} МБ — сожмите фото`);
      return;
    }

    setPreview(URL.createObjectURL(file));
    setPhase("uploading");
    const supabase = createSupabaseBrowser();

    try {
      // 1. Загрузка в Storage
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${seller.id}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("licenses")
        .upload(path, file, { upsert: true });
      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("licenses").getPublicUrl(path);

      // 2. AI-проверка
      setPhase("checking");
      const response = await fetch("/api/license/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sellerId: seller.id, imageUrl: publicUrl }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Ошибка проверки");

      if (data.status === "ai_approved") {
        toast.success("AI одобрил лицензию! Осталось одобрение инспектора");
      } else {
        toast.error("AI отклонил документ — посмотрите замечания ниже");
      }
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Что-то пошло не так");
    } finally {
      setPhase("idle");
    }
  }

  const busy = phase !== "idle";
  const imageSrc = preview ?? seller.license_image_url;

  return (
    <div className="space-y-6">
      {/* Статус */}
      <StatusBanner status={status} />

      {/* Фото + загрузка */}
      <div className="glass-card p-6">
        {imageSrc ? (
          <div className="relative h-64 w-full overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageSrc}
              alt="Фото лицензии"
              className="h-full w-full object-contain"
            />
          </div>
        ) : (
          <div className="flex h-48 items-center justify-center rounded-2xl border-2 border-dashed border-white/15 text-white/40">
            Фото лицензии ещё не загружено
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
            e.target.value = "";
          }}
        />

        <button
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="btn-coral mt-5 flex w-full items-center justify-center gap-2 disabled:opacity-60"
        >
          {phase === "uploading" ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" /> Загружаем фото...
            </>
          ) : phase === "checking" ? (
            <>
              <Sparkles className="h-5 w-5 animate-pulse" /> AI проверяет документ...
            </>
          ) : imageSrc ? (
            <>
              <RefreshCw className="h-5 w-5" /> Загрузить другое фото
            </>
          ) : (
            <>
              <Upload className="h-5 w-5" /> Загрузить фото лицензии
            </>
          )}
        </button>
      </div>

      {/* Результат AI-проверки */}
      {result && (
        <div className="glass-card p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-caspian-300" />
            <h2 className="text-lg font-bold">Результат AI-проверки</h2>
            <span className="ml-auto rounded-full bg-white/10 px-3 py-1 text-xs">
              уверенность {(result.confidence * 100).toFixed(0)}%
            </span>
          </div>

          <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <Field label="Документ" value={result.document_type} />
            <Field label="Номер лицензии" value={result.license_number} />
            <Field label="Владелец" value={result.full_name} />
            <Field label="Кем выдана" value={result.issued_by} />
            <Field label="Дата выдачи" value={result.issued_at} />
            <Field label="Действует до" value={result.expires_at} />
            <Field
              label="Квота"
              value={result.quota_kg ? `${result.quota_kg} кг` : null}
            />
          </dl>

          {result.issues.length > 0 && (
            <div className="mt-4 rounded-xl border border-coral-500/30 bg-coral-500/10 p-4">
              <p className="text-sm font-semibold text-coral-300">Замечания:</p>
              <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-white/70">
                {result.issues.map((issue, i) => (
                  <li key={i}>{issue}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatusBanner({ status }: { status: Seller["license_status"] }) {
  const config = {
    pending: {
      icon: Clock,
      className: "border-yellow-400/30 bg-yellow-400/10 text-yellow-300",
      text: "Лицензия ещё не проверена — загрузите фото документа",
    },
    ai_approved: {
      icon: Clock,
      className: "border-caspian-400/30 bg-caspian-400/10 text-caspian-300",
      text: "AI одобрил документ — ожидается финальное решение инспектора",
    },
    approved: {
      icon: CheckCircle2,
      className: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
      text: "Лицензия подтверждена инспектором — можно продавать улов!",
    },
    rejected: {
      icon: XCircle,
      className: "border-coral-500/30 bg-coral-500/10 text-coral-300",
      text: "Документ отклонён — изучите замечания и загрузите корректное фото",
    },
  }[status];

  const Icon = config.icon;
  return (
    <div className={`glass flex items-center gap-3 rounded-2xl border p-4 ${config.className}`}>
      <Icon className="h-5 w-5 shrink-0" />
      <p className="text-sm font-medium">{config.text}</p>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-white/40">{label}</dt>
      <dd className="mt-0.5 font-medium">{value || "—"}</dd>
    </div>
  );
}
