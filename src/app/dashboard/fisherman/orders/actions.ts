"use server";

import { revalidatePath } from "next/cache";
import { requireProfile, ensureSeller } from "@/lib/auth";
import { confirmOrderCore, rejectOrderCore } from "@/lib/orders";

/** Проверка: заказ принадлежит текущему продавцу. */
async function ownsOrder(orderId: string): Promise<boolean> {
  const { supabase, profile } = await requireProfile("fisherman");
  const seller = await ensureSeller(profile);
  if (!seller) return false;

  const { data } = await supabase
    .from("orders")
    .select("id")
    .eq("id", orderId)
    .eq("seller_id", seller.id)
    .maybeSingle();

  return Boolean(data);
}

export async function confirmOrder(orderId: string) {
  if (!(await ownsOrder(orderId))) return;
  await confirmOrderCore(orderId);

  revalidatePath("/dashboard/fisherman/orders");
  revalidatePath("/dashboard/fisherman");
  revalidatePath("/dashboard/buyer");
}

export async function rejectOrder(orderId: string) {
  if (!(await ownsOrder(orderId))) return;
  await rejectOrderCore(orderId);

  revalidatePath("/dashboard/fisherman/orders");
  revalidatePath("/dashboard/fisherman");
}
