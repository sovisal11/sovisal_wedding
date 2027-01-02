-- 0003_public_wish_rpcs.sql
-- Safe SECURITY DEFINER RPCs for anonymous wish lookup/upsert by invite_code
-- Ensures web_anon can never list guests or invite codes.

CREATE OR REPLACE FUNCTION api.get_invitation_by_code(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_guest RECORD;
    v_wish RECORD;
BEGIN
    IF p_code IS NULL OR p_code !~ '^[A-HJ-NP-Z2-9]{8}$' THEN
        RETURN NULL;
    END IF;

    SELECT id, name, guest_group INTO v_guest
    FROM guests
    WHERE invite_code = p_code;

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    SELECT message, updated_at INTO v_wish
    FROM wishes
    WHERE guest_id = v_guest.id;

    RETURN jsonb_build_object(
        'guest', jsonb_build_object(
            'name', v_guest.name,
            'group', v_guest.guest_group
        ),
        'wish', CASE
            WHEN v_wish IS NOT NULL THEN jsonb_build_object(
                'message', v_wish.message,
                'updated_at', v_wish.updated_at
            )
            ELSE NULL
        END
    );
END;
$$;

GRANT EXECUTE ON FUNCTION api.get_invitation_by_code(TEXT) TO web_anon, wedding_admin;
