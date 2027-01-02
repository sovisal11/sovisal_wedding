-- 0002_rls_and_roles.sql
-- PostgREST roles, Row-Level Security (RLS), and API views

CREATE SCHEMA IF NOT EXISTS api;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'web_anon') THEN
        CREATE ROLE web_anon NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'wedding_admin') THEN
        CREATE ROLE wedding_admin NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticator') THEN
        CREATE ROLE authenticator NOINHERIT LOGIN PASSWORD 'authenticator_pass';
    END IF;
END
$$;

GRANT web_anon TO authenticator;
GRANT wedding_admin TO authenticator;

GRANT USAGE ON SCHEMA public, api TO web_anon, wedding_admin;

-- Enable RLS on all tables
ALTER TABLE event_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishes ENABLE ROW LEVEL SECURITY;
ALTER TABLE gifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedule_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_rate_limits ENABLE ROW LEVEL SECURITY;

-- Public read access for invitation display (settings & schedule only)
CREATE POLICY public_read_event_settings ON event_settings
    FOR SELECT TO web_anon
    USING (visibility = 'public');

CREATE POLICY public_read_schedule ON schedule_items
    FOR SELECT TO web_anon
    USING (true);

-- Admin full access policies
CREATE POLICY admin_all_event_settings ON event_settings FOR ALL TO wedding_admin USING (true) WITH CHECK (true);
CREATE POLICY admin_all_guests ON guests FOR ALL TO wedding_admin USING (true) WITH CHECK (true);
CREATE POLICY admin_all_wishes ON wishes FOR ALL TO wedding_admin USING (true) WITH CHECK (true);
CREATE POLICY admin_all_gifts ON gifts FOR ALL TO wedding_admin USING (true) WITH CHECK (true);
CREATE POLICY admin_all_schedule ON schedule_items FOR ALL TO wedding_admin USING (true) WITH CHECK (true);
CREATE POLICY admin_all_photos ON photos FOR ALL TO wedding_admin USING (true) WITH CHECK (true);

-- Table grants
GRANT SELECT ON event_settings, schedule_items TO web_anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON event_settings, guests, wishes, gifts, schedule_items, photos TO wedding_admin;

-- PostgREST Views
CREATE OR REPLACE VIEW api.dashboard_stats WITH (security_invoker = true) AS
SELECT
    (SELECT COUNT(*)::int FROM guests) AS total_guests,
    (SELECT COUNT(*)::int FROM guests WHERE invite_status = 'invited') AS invited_guests,
    (SELECT COUNT(*)::int FROM wishes) AS total_wishes,
    (SELECT COUNT(*)::int FROM photos WHERE telegram_status = 'sent') AS total_photos,
    (SELECT COALESCE(SUM(amount_khr), 0)::bigint FROM gifts) AS total_gift_khr,
    (SELECT COALESCE(SUM(amount_usd), 0)::numeric(12,2) FROM gifts) AS total_gift_usd,
    (SELECT COUNT(DISTINCT guest_id)::int FROM gifts WHERE guest_id IS NOT NULL) AS gifted_guest_count,
    (SELECT COUNT(*)::int FROM gifts) AS total_gift_entries,
    (SELECT COUNT(*)::int FROM gifts WHERE payment_method = 'cash') AS cash_gift_count,
    (SELECT COUNT(*)::int FROM gifts WHERE payment_method = 'khqr') AS khqr_gift_count;

CREATE OR REPLACE VIEW api.admin_wishes WITH (security_invoker = true) AS
SELECT
    w.guest_id,
    g.name AS guest_name,
    g.invite_code,
    w.message,
    w.updated_at
FROM wishes w
JOIN guests g ON g.id = w.guest_id
ORDER BY w.updated_at DESC;

CREATE OR REPLACE VIEW api.admin_gifts WITH (security_invoker = true) AS
SELECT
    gf.id,
    gf.guest_id,
    g.name AS linked_guest_name,
    g.guest_group,
    gf.contributor_name,
    gf.amount_khr,
    gf.amount_usd,
    gf.payment_method,
    gf.notes,
    gf.recorded_at
FROM gifts gf
LEFT JOIN guests g ON g.id = gf.guest_id
ORDER BY gf.recorded_at DESC;

GRANT SELECT ON api.dashboard_stats, api.admin_wishes, api.admin_gifts TO wedding_admin;
