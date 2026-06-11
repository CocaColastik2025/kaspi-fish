import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServer } from "@/lib/supabase";
import { notifyBuyersAboutCatch } from "@/lib/notify";
import type { Catch, Seller } from "@/types/db";

export const maxDuration = 60;

interface CreateCatchBody {
  species?: string;
  weight_kg?: number;
  price_per_kg?: number;
  catch_date?: string;
  zone_id?: string | null;
  description?: string | null;
  photo_url?: string | null;
  source_input?: "manual" | "voice";
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CreateCatchBody;

    if (!body.species || !body.weight_kg || body.weight_kg <= 0) {
      return NextResponse.json(
        { error: "Укажите вид рыбы и вес" },
        { status: 400 }
      );
    }
    if (body.price_per_kg == null || body.price_per_kg < 0) {
      return NextResponse.json({ error: "Укажите цену за кг" }, { status: 400 });
    }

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
      .eq("profile_id", user.id)
      .single<Seller>();

    if (!seller) {
      return NextResponse.json(
        { error: "Профиль продавца не найден" },
        { status: 403 }
      );
    }
    if (seller.license_status !== "approved") {
      return NextResponse.json(
        { error: "Публиковать улов можно только с подтверждённой лицензией" },
        { status: 403 }
      );
    }

    // Создаём партию (квота обновится триггером в БД)
    const { data: created, error: insertError } = await supabase
      .from("catches")
      .insert({
        seller_id: seller.id,
        species: body.species,
        weight_kg: body.weight_kg,
        price_per_kg: body.price_per_kg,
        catch_date: body.catch_date ?? new Date().toISOString().slice(0, 10),
        zone_id: body.zone_id || null,
        description: body.description || null,
        photo_url: body.photo_url || null,
        source_input: body.source_input ?? "manual",
      })
      .select("*")
      .single<Catch>();

    if (insertError || !created) {
      return NextResponse.json(
        { error: insertError?.message ?? "Не удалось сохранить улов" },
        { status: 500 }
      );
    }

    // QR-трейсабилити: ссылка на публичную страницу партии
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const qrPayload = `${appUrl}/trace/${created.id}`;
    await supabase
      .from("catches")
      .update({ qr_code: qrPayload })
      .eq("id", created.id);

    // Уведомляем подходящих покупателей (не валим запрос при сбое рассылки)
    let notified = 0;
    try {
      notified = await notifyBuyersAboutCatch(created, seller);
    } catch {
      notified = 0;
    }

    return NextResponse.json({
      id: created.id,
      qr_code: qrPayload,
      notified,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Внутренняя ошибка";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
