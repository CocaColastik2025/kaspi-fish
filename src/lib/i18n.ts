import { cookies } from "next/headers";
import type { Lang } from "@/lib/dictionaries";

/** Текущий язык из cookie (только сервер). По умолчанию русский. */
export function getLang(): Lang {
  return cookies().get("lang")?.value === "kk" ? "kk" : "ru";
}
