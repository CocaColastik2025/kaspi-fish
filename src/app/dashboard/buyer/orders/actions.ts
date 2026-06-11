"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { completeOrderCore } from "@/lib/orders";

/** Покупатель подтверждает получение заказа (confirmed → completed). */
export async function completeOrder(orderId: string) {
  const { supabase, profile } = await requireProfile("buyer");

  // Заказ должен принадлежать текущему покупателю
  const { data } = await supabase
    .from("orders")
    .select("id")
    .eq("id", orderId)
    .eq("buyer_id", profile.id)
    .maybeSingle();
  if (!data) return;

  await completeOrderCore(orderId);

  revalidatePath("/dashboard/buyer/orders");
  revalidatePath("/dashboard/buyer");
}
