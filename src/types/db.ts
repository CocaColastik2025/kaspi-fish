// Типы данных, соответствующие supabase_schema.sql

export type Role = "fisherman" | "inspector" | "buyer";

export type LicenseStatus = "pending" | "ai_approved" | "approved" | "rejected";

export type CatchStatus = "available" | "reserved" | "sold";

export type OrderStatus = "pending" | "confirmed" | "completed" | "cancelled";

export interface Profile {
  id: string;
  role: Role;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  telegram_chat_id: string | null;
  created_at: string;
  updated_at: string;
}

/** Структурированный результат AI-проверки лицензии (Claude Vision). */
export interface LicenseCheckResult {
  valid: boolean;
  confidence: number; // 0..1
  document_type: string | null;
  license_number: string | null;
  full_name: string | null;
  issued_by: string | null;
  issued_at: string | null;
  expires_at: string | null;
  quota_kg: number | null;
  issues: string[];
}

export interface Seller {
  id: string;
  profile_id: string;
  company_name: string | null;
  region: string | null;
  whatsapp_phone: string | null;
  license_number: string | null;
  license_image_url: string | null;
  license_status: LicenseStatus;
  ai_check_result: LicenseCheckResult | null;
  verified_by: string | null;
  verified_at: string | null;
  quota_total_kg: number;
  quota_used_kg: number;
  eco_rating: number;
  created_at: string;
  updated_at: string;
}

export interface FishingZone {
  id: string;
  name: string;
  description: string | null;
  center_lat: number;
  center_lng: number;
  radius_km: number;
  catch_probability: number;
  top_species: string[];
  water_temp_c: number | null;
  season_factor: number;
  updated_at: string;
}

export interface Catch {
  id: string;
  seller_id: string;
  zone_id: string | null;
  species: string;
  weight_kg: number;
  price_per_kg: number;
  catch_date: string;
  description: string | null;
  photo_url: string | null;
  latitude: number | null;
  longitude: number | null;
  status: CatchStatus;
  qr_code: string | null;
  source_input: "manual" | "voice" | "whatsapp";
  created_at: string;
}

export interface BuyerPreference {
  id: string;
  profile_id: string;
  species: string[];
  max_price_per_kg: number | null;
  min_weight_kg: number | null;
  regions: string[];
  notify_telegram: boolean;
  notify_whatsapp: boolean;
  created_at: string;
  updated_at: string;
}

/** Партия улова с данными продавца (для витрины покупателя). */
export interface CatchWithSeller extends Catch {
  seller: Pick<
    Seller,
    "company_name" | "eco_rating" | "region" | "whatsapp_phone"
  > | null;
}

export interface Order {
  id: string;
  catch_id: string;
  buyer_id: string;
  seller_id: string;
  quantity_kg: number;
  total_price: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
}

/** Заказ глазами покупателя. */
export interface BuyerOrder extends Order {
  catch: Pick<Catch, "species" | "price_per_kg" | "catch_date"> | null;
  seller: Pick<Seller, "company_name" | "whatsapp_phone"> | null;
}

/** Заказ глазами продавца. */
export interface SellerOrder extends Order {
  catch: Pick<Catch, "species" | "price_per_kg" | "weight_kg"> | null;
  buyer: Pick<Profile, "full_name" | "phone"> | null;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Ждёт подтверждения",
  confirmed: "Подтверждён",
  completed: "Завершён",
  cancelled: "Отменён",
};

export interface Establishment {
  id: string;
  name: string;
  type: "restaurant" | "cafe" | "shop" | "market";
  description: string | null;
  address: string | null;
  phone: string | null;
  latitude: number;
  longitude: number;
  works_with_platform: boolean;
  rating: number | null;
  created_at: string;
}

export interface AppNotification {
  id: string;
  profile_id: string | null;
  type: "info" | "new_catch" | "order" | "quota_alert" | "license";
  title: string;
  body: string | null;
  payload: Record<string, unknown> | null;
  is_read: boolean;
  created_at: string;
}

export const ROLE_LABELS: Record<Role, string> = {
  fisherman: "Рыбак",
  inspector: "Инспектор",
  buyer: "Покупатель",
};
