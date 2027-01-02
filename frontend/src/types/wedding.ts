export type InviteStatus = 'invited' | 'not_invited';
export type PaymentMethod = 'cash' | 'khqr';
export type Language = 'km' | 'en';

export interface Guest {
  id: string;
  name: string;
  invite_code: string;
  invite_status: InviteStatus;
  guest_group: string;
  phone: string;
  occupation: string;
  address: string;
  notes: string;
  created_at: string;
}

export interface WishRecord {
  guest_id: string;
  guest_name: string;
  invite_code: string;
  message: string;
  updated_at: string;
}

export interface GiftRecord {
  id: string;
  guest_id: string | null;
  linked_guest_name?: string | null;
  guest_group?: string | null;
  contributor_name: string;
  amount_khr: number;
  amount_usd: number;
  payment_method: PaymentMethod;
  notes: string;
  recorded_at: string;
}

export interface ScheduleItem {
  id: string;
  event_date: string;
  event_time: string;
  title_km: string;
  title_en: string;
  description_km: string;
  description_en: string;
  sort_order: number;
}

export interface EventSettings {
  id: string;
  groom_name_en: string;
  groom_name_km: string;
  bride_name_en: string;
  bride_name_km: string;
  groom_father_en: string;
  groom_father_km: string;
  groom_mother_en: string;
  groom_mother_km: string;
  bride_father_en: string;
  bride_father_km: string;
  bride_mother_en: string;
  bride_mother_km: string;
  venue_name_en: string;
  venue_name_km: string;
  address_en: string;
  address_km: string;
  google_maps_url: string;
  ceremony_at: string;
  timezone: string;
  visibility: 'public' | 'private';
  disallow_duplicate_guest_names: boolean;
  cover_image_url: string | null;
  khqr_usd_url: string | null;
  khqr_khr_url: string | null;
}

export interface DashboardStats {
  totalGuests: number;
  invitedGuests: number;
  totalWishes: number;
  totalPhotos: number;
  totalGiftKhr: number;
  totalGiftUsd: number;
  giftedGuestCount: number;
  totalGiftEntries: number;
  cashGiftCount: number;
  khqrGiftCount: number;
}

export interface PhotoRecord {
  photo_id: string;
  captured_at: string;
  style: string;
  orientation: 'portrait' | 'landscape';
  telegram_status: 'pending' | 'sent' | 'failed';
  telegram_message_id: number | null;
}
