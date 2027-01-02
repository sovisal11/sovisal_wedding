-- 0001_initial_schema.sql
-- Core PostgreSQL schema for Sovisal & Chhun Y Wedding Platform

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS event_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    groom_name_en TEXT NOT NULL DEFAULT 'Loeung Sovisal',
    groom_name_km TEXT NOT NULL DEFAULT 'លឿង សុវិសាល',
    bride_name_en TEXT NOT NULL DEFAULT 'LY Chhun Y',
    bride_name_km TEXT NOT NULL DEFAULT 'លី ឈុនអ៊ី',
    groom_father_en TEXT NOT NULL DEFAULT 'H.E. Doung Loeung',
    groom_father_km TEXT NOT NULL DEFAULT 'ឯកឧត្តម ដូង លឿង',
    groom_mother_en TEXT NOT NULL DEFAULT 'LCT Sean Kimnang',
    groom_mother_km TEXT NOT NULL DEFAULT 'លោកជំទាវ ស៊ាន គីមណាង',
    bride_father_en TEXT NOT NULL DEFAULT 'Mr LY Youlong',
    bride_father_km TEXT NOT NULL DEFAULT 'លោក លី យូឡុង',
    bride_mother_en TEXT NOT NULL DEFAULT 'Mrs Sam Keang',
    bride_mother_km TEXT NOT NULL DEFAULT 'លោកស្រី សំ គាង',
    venue_name_en TEXT NOT NULL DEFAULT 'Tonle Bassac Restaurant Function Hall',
    venue_name_km TEXT NOT NULL DEFAULT 'ភោជនីយដ្ឋាន ទន្លេបាសាក់ ២',
    address_en TEXT NOT NULL DEFAULT 'Phnom Penh, Cambodia',
    address_km TEXT NOT NULL DEFAULT 'រាជធានីភ្នំពេញ ប្រទេសកម្ពុជា',
    google_maps_url TEXT NOT NULL DEFAULT 'https://maps.app.goo.gl/Evz8sde4L2s1Bg7U9?g_st=ic',
    ceremony_at TIMESTAMPTZ NOT NULL DEFAULT '2027-01-18T06:00:00+07:00',
    timezone TEXT NOT NULL DEFAULT 'Asia/Phnom_Penh',
    visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
    disallow_duplicate_guest_names BOOLEAN NOT NULL DEFAULT true,
    cover_image_url TEXT DEFAULT '/assets/photos/pre-wedding/photo-01.jpg',
    khqr_usd_url TEXT,
    khqr_khr_url TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed default single-event configuration row if none exists
INSERT INTO event_settings (id)
SELECT '00000000-0000-0000-0000-000000000001'::uuid
WHERE NOT EXISTS (SELECT 1 FROM event_settings);

CREATE TABLE IF NOT EXISTS guests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 160),
    invite_code CHAR(8) NOT NULL UNIQUE CHECK (invite_code ~ '^[A-HJ-NP-Z2-9]{8}$'),
    invite_status TEXT NOT NULL DEFAULT 'not_invited' CHECK (invite_status IN ('invited', 'not_invited')),
    guest_group TEXT NOT NULL DEFAULT 'general',
    phone TEXT DEFAULT '',
    occupation TEXT DEFAULT '',
    address TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    source_key TEXT UNIQUE
);

CREATE TABLE IF NOT EXISTS wishes (
    guest_id UUID PRIMARY KEY REFERENCES guests(id) ON DELETE CASCADE,
    message TEXT NOT NULL CHECK (char_length(btrim(message)) BETWEEN 1 AND 2000),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS gifts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    guest_id UUID REFERENCES guests(id) ON DELETE SET NULL,
    contributor_name TEXT NOT NULL CHECK (char_length(btrim(contributor_name)) BETWEEN 1 AND 160),
    amount_khr BIGINT NOT NULL DEFAULT 0 CHECK (amount_khr >= 0),
    amount_usd NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (amount_usd >= 0),
    payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'khqr')),
    notes TEXT DEFAULT '',
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS schedule_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_date DATE NOT NULL DEFAULT '2027-01-18',
    event_time TEXT NOT NULL CHECK (char_length(btrim(event_time)) BETWEEN 1 AND 40),
    title_km TEXT NOT NULL CHECK (char_length(btrim(title_km)) BETWEEN 1 AND 160),
    title_en TEXT NOT NULL CHECK (char_length(btrim(title_en)) BETWEEN 1 AND 160),
    description_km TEXT DEFAULT '',
    description_en TEXT DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS photos (
    photo_id TEXT PRIMARY KEY,
    captured_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    style TEXT NOT NULL,
    orientation TEXT NOT NULL CHECK (orientation IN ('portrait', 'landscape')),
    telegram_status TEXT NOT NULL CHECK (telegram_status IN ('pending', 'sent', 'failed')),
    telegram_message_id BIGINT,
    guest_id UUID REFERENCES guests(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS api_rate_limits (
    key_hash TEXT PRIMARY KEY,
    window_started BIGINT NOT NULL,
    request_count INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS guests_name_idx ON guests(lower(name));
CREATE INDEX IF NOT EXISTS guests_group_idx ON guests(guest_group);
CREATE INDEX IF NOT EXISTS wishes_updated_at_idx ON wishes(updated_at DESC);
CREATE INDEX IF NOT EXISTS gifts_recorded_at_idx ON gifts(recorded_at DESC);
CREATE INDEX IF NOT EXISTS gifts_guest_id_idx ON gifts(guest_id);
CREATE INDEX IF NOT EXISTS schedule_sort_idx ON schedule_items(event_date, sort_order);
CREATE INDEX IF NOT EXISTS photos_captured_at_idx ON photos(captured_at DESC);
CREATE INDEX IF NOT EXISTS photos_guest_id_idx ON photos(guest_id);
