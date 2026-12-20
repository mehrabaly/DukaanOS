-- ==========================================
-- DUKAANOS USER MANAGEMENT
-- ==========================================

CREATE FUNCTION public.manage_team_member(
    p_actor_id UUID,
    p_target_id UUID,
    p_action TEXT,
    p_full_name TEXT DEFAULT NULL,
    p_role TEXT DEFAULT NULL,
    p_is_active BOOLEAN DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_actor public.profiles%ROWTYPE;
    v_target public.profiles%ROWTYPE;
    v_result public.profiles%ROWTYPE;
BEGIN

    -- Validate supplied identifiers

    IF p_actor_id IS NULL OR p_target_id IS NULL THEN
        RAISE EXCEPTION 'Invalid user identifier.';
    END IF;

    -- Prevent self-modification

    IF p_actor_id = p_target_id THEN
        RAISE EXCEPTION 'You cannot modify your own account.';
    END IF;

    -- Validate management action

    IF p_action IS NULL OR p_action NOT IN (
        'create',
        'update',
        'activate',
        'deactivate'
    ) THEN
        RAISE EXCEPTION 'Invalid management action.';
    END IF;

    -- Lock profiles in a consistent order

    PERFORM id
    FROM public.profiles
    WHERE id IN (p_actor_id, p_target_id)
    ORDER BY id
    FOR UPDATE;

    -- Verify acting user

    SELECT *
    INTO v_actor
    FROM public.profiles
    WHERE id = p_actor_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Acting account not found.';
    END IF;

    IF v_actor.is_active IS NOT TRUE THEN
        RAISE EXCEPTION 'Your account is inactive.';
    END IF;

    IF v_actor.role IS NULL OR
       v_actor.role NOT IN ('owner', 'admin') THEN

        RAISE EXCEPTION 'Insufficient permissions.';

    END IF;

    -- ======================================
    -- CREATE TEAM MEMBER
    -- ======================================

    IF p_action = 'create' THEN

        IF EXISTS (
            SELECT 1
            FROM public.profiles
            WHERE id = p_target_id
        ) THEN
            RAISE EXCEPTION 'Profile already exists.';
        END IF;

        IF p_full_name IS NULL OR
           length(trim(p_full_name)) NOT BETWEEN 2 AND 100 THEN

            RAISE EXCEPTION 'Name must contain 2 to 100 characters.';

        END IF;

        IF p_role IS NULL OR
           p_role NOT IN ('employee', 'admin') THEN

            RAISE EXCEPTION 'Invalid account role.';

        END IF;

        IF v_actor.role = 'admin'
           AND p_role <> 'employee' THEN

            RAISE EXCEPTION 'Only the owner can create administrators.';

        END IF;

        INSERT INTO public.profiles (
            id,
            full_name,
            role,
            is_active
        )
        VALUES (
            p_target_id,
            trim(p_full_name),
            p_role,
            TRUE
        )
        RETURNING * INTO v_result;

    ELSE

        -- ==================================
        -- EXISTING ACCOUNT MANAGEMENT
        -- ==================================

        SELECT *
        INTO v_target
        FROM public.profiles
        WHERE id = p_target_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Team member not found.';
        END IF;

        -- Protect owner accounts

        IF v_target.role = 'owner' THEN
            RAISE EXCEPTION 'The owner account is protected.';
        END IF;

        -- Administrators manage employees only

        IF v_actor.role = 'admin'
           AND v_target.role IS DISTINCT FROM 'employee' THEN

            RAISE EXCEPTION 'Administrators can only manage employees.';

        END IF;

        -- ==================================
        -- UPDATE ACCOUNT
        -- ==================================

        IF p_action = 'update' THEN

            IF p_full_name IS NULL OR
               length(trim(p_full_name)) NOT BETWEEN 2 AND 100 THEN

                RAISE EXCEPTION 'Name must contain 2 to 100 characters.';

            END IF;

            IF p_role IS NULL OR
               p_role NOT IN ('employee', 'admin') THEN

                RAISE EXCEPTION 'Invalid account role.';

            END IF;

            IF v_actor.role = 'admin'
               AND p_role <> 'employee' THEN

                RAISE EXCEPTION 'Only the owner can assign administrator roles.';

            END IF;

            UPDATE public.profiles
            SET
                full_name = trim(p_full_name),
                role = p_role
            WHERE id = p_target_id
            RETURNING * INTO v_result;

        -- ==================================
        -- ACTIVATE ACCOUNT
        -- ==================================

        ELSIF p_action = 'activate' THEN

            UPDATE public.profiles
            SET is_active = TRUE
            WHERE id = p_target_id
            RETURNING * INTO v_result;

        -- ==================================
        -- DEACTIVATE ACCOUNT
        -- ==================================

        ELSIF p_action = 'deactivate' THEN

            UPDATE public.profiles
            SET is_active = FALSE
            WHERE id = p_target_id
            RETURNING * INTO v_result;

        END IF;

    END IF;

    -- Return updated profile

    RETURN jsonb_build_object(
        'success', TRUE,
        'action', p_action,
        'id', v_result.id,
        'full_name', v_result.full_name,
        'role', v_result.role,
        'is_active', v_result.is_active
    );

END;
$$;

-- ==========================================
-- BACKEND ACCESS PERMISSIONS
-- ==========================================

REVOKE ALL ON FUNCTION public.manage_team_member(
    UUID, UUID, TEXT, TEXT, TEXT, BOOLEAN
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.manage_team_member(
    UUID, UUID, TEXT, TEXT, TEXT, BOOLEAN
) TO service_role;

GRANT SELECT, INSERT, UPDATE
ON public.profiles
TO service_role;

-- Prevent direct frontend profile modification

REVOKE INSERT, UPDATE, DELETE
ON public.profiles
FROM PUBLIC, anon, authenticated;