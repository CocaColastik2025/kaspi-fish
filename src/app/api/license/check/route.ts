import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServer, createSupabaseAdmin } from "@/lib/supabase";
import { askGeminiVisionJSON, type ImageMediaType } from "@/lib/gemini";
import type { LicenseCheckResult, Seller } from "@/types/db";

export const maxDuration = 60; // vision-анализ может занимать до минуты

const MAX_IMAGE_BYTES = 4.5 * 1024 * 1024; // лимит Claude API ~5MB на изображение

const SYSTEM_PROMPT = `Ты — эксперт по проверке документов рыболовной отрасли Казахстана.
Тебе показывают фото документа, заявленного как лицензия (разрешение) на рыболовство.

Проверь:
1. Это действительно рыболовная лицензия/разрешение (а не другой документ или случайное фото)?
2. Читаются ли ключевые поля: номер, ФИО/название организации, кем выдана, срок действия, квота?
3. Не истёк ли срок действия (сегодня ${new Date().toISOString().slice(0, 10)})?
4. Есть ли признаки подделки или редактирования?

Будь снисходителен к качеству фото (снято на телефон), но строг к сути документа.`;

const USER_PROMPT = `Проанализируй документ и верни JSON ровно такой структуры:
{
  "valid": boolean,            // это действующая рыболовная лицензия?
  "confidence": number,        // уверенность 0..1
  "document_type": string,     // что это за документ на самом деле
  "license_number": string|null,
  "full_name": string|null,    // владелец (ФИО или организация)
  "issued_by": string|null,    // кем выдана
  "issued_at": string|null,    // дата выдачи YYYY-MM-DD
  "expires_at": string|null,   // действует до YYYY-MM-DD
  "quota_kg": number|null,     // квота в кг, если указана
  "issues": string[]           // список проблем на русском (пусто, если всё ок)
}`;

function toMediaType(contentType: string | null): ImageMediaType {
  if (contentType === "image/png") return "image/png";
  if (contentType === "image/webp") return "image/webp";
  if (contentType === "image/gif") return "image/gif";
  return "image/jpeg";
}

export async function POST(request: Request) {
  try {
    const { sellerId, imageUrl } = (await request.json()) as {
      sellerId?: string;
      imageUrl?: string;
    };
    if (!sellerId || !imageUrl) {
      return NextResponse.json(
        { error: "Нужны sellerId и imageUrl" },
        { status: 400 }
      );
    }

    // Авторизация: только владелец записи продавца
    const supabase = createSupabaseServer(cookies());
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const { data: seller } = await supabase
      .from("sellers")
      .select("*")
      .eq("id", sellerId)
      .single<Seller>();

    if (!seller || seller.profile_id !== user.id) {
      return NextResponse.json({ error: "Нет доступа" }, { status: 403 });
    }

    // Скачиваем фото из Supabase Storage
    const imageResponse = await fetch(imageUrl);
    if (!imageResponse.ok) {
      return NextResponse.json(
        { error: "Не удалось загрузить изображение" },
        { status: 400 }
      );
    }
    const buffer = Buffer.from(await imageResponse.arrayBuffer());
    if (buffer.length > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "Фото больше 4.5 МБ — сожмите и попробуйте снова" },
        { status: 400 }
      );
    }

    // AI-проверка
    const result = await askGeminiVisionJSON<LicenseCheckResult>({
      imageBase64: buffer.toString("base64"),
      mediaType: toMediaType(imageResponse.headers.get("content-type")),
      prompt: USER_PROMPT,
      system: SYSTEM_PROMPT,
    });

    const aiApproved = result.valid && result.confidence >= 0.6;
    const newStatus = aiApproved ? "ai_approved" : "rejected";

    const { error: updateError } = await supabase
      .from("sellers")
      .update({
        license_image_url: imageUrl,
        ai_check_result: result,
        license_number: result.license_number ?? seller.license_number,
        license_status: newStatus,
        ...(result.quota_kg && result.quota_kg > 0
          ? { quota_total_kg: result.quota_kg }
          : {}),
      })
      .eq("id", sellerId);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // Алерт инспекторам о новой заявке (admin-клиент: RLS не пускает insert от рыбака)
    if (aiApproved) {
      try {
        const admin = createSupabaseAdmin();
        await admin.from("notifications").insert({
          profile_id: null,
          type: "license",
          title: "Новая лицензия ждёт одобрения",
          body: `${result.full_name ?? seller.company_name ?? "Продавец"} — AI-проверка пройдена (уверенность ${(result.confidence * 100).toFixed(0)}%)`,
          payload: { seller_id: sellerId },
        });
      } catch {
        // некритично для основного потока
      }
    }

    return NextResponse.json({ status: newStatus, result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Внутренняя ошибка";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
