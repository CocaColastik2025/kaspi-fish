import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";

/** Точка входа после логина: разводим по ролевым дашбордам. */
export default async function DashboardIndex() {
  const { profile } = await requireProfile();
  redirect(`/dashboard/${profile.role}`);
}
