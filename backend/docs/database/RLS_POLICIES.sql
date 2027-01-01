-- =============================================================================
-- LinkPulse — Hybrid Security Architecture (Option 2A + Option 2B)
--             PostgreSQL Roles, Privileges, RLS Policies & Public Redirect Function
-- Target DBMS : PostgreSQL 17.12 (Supabase, region: West EU / Ireland)
-- Schema      : public
-- Auth Model  : Custom FastAPI JWT (HS256, INTEGER sub) + bcrypt.
--               NO Supabase Auth — auth.uid() MUST NOT be used.
-- Status      : PROPOSED — NOT YET APPLIED ON SUPABASE
--               (User-reported live state: RLS enabled on all 4 tables,
--                pg_policies = 0 rows. Policies & function below are awaiting
--                backend adaptation by Elissa and final approval.)
-- =============================================================================
-- IMPORTANT WARNINGS — READ BEFORE EXECUTING:
--   1. Do NOT apply these policies or switch FastAPI to linkpulse_app until
--      Elissa finishes the required backend changes (see DATABASE.md Section 8):
--        - dependencies.py: set_rls_context() + SQLAlchemy after_begin hook
--          (is_local = true REQUIRED for Session Pooler safety!)
--        - auth_routes.py: .strip().lower(), auth_flow='register'/'login',
--          IntegrityError handling (SQLSTATE 23505 on uq_users_email -> 409)
--        - url_service.py: IntegrityError handling (23505 on uq_urls_short_code)
--          and calling resolve_and_record_click() for public redirects.
--   2. This file contains NO real passwords, secrets, or connection strings.
--   3. SUPABASE-SPECIFIC LIMITATIONS TO VERIFY:
--        - Custom roles via Supavisor Session Pooler (port 5432) typically
--          connect using username format: linkpulse_app.<project-ref>
--          (verify exact format in Supabase Dashboard).
--        - Default privileges set by supabase_admin in schema public cannot
--          always be altered by the postgres role; verify effective grants
--          with verify_supabase.sql (Section 9).
--        - Sequence names should be confirmed with pg_get_serial_sequence().
--        - Keep the postgres (owner) role ONLY for DDL/Alembic migrations;
--          run FastAPI ONLY with linkpulse_app (NOSUPERUSER, NOBYPASSRLS).
--   4. SECURITY DEFINER WARNING:
--        - resolve_and_record_click() runs with the privileges of its owner
--          (typically postgres, which bypasses RLS). Keep it minimal, keep
--          search_path = pg_catalog, public, pg_temp, keep all references
--          schema-qualified, and always REVOKE EXECUTE FROM PUBLIC, anon,
--          authenticated.
-- =============================================================================

-- =============================================================================
-- SECTION 1: DEDICATED LEAST-PRIVILEGE RUNTIME ROLE (PROPOSED — NOT APPLIED)
-- =============================================================================
-- Replace <GENERATE_STRONG_PASSWORD_LOCALLY> locally in Supabase SQL Editor.
-- NEVER commit a real password to Git.

/*
CREATE ROLE linkpulse_app
    LOGIN
    PASSWORD '<GENERATE_STRONG_PASSWORD_LOCALLY>'
    NOSUPERUSER
    NOCREATEDB
    NOCREATEROLE
    NOINHERIT
    NOBYPASSRLS;

-- Verify role attributes immediately after creation:
--   rolsuper = false, rolbypassrls = false, rolcanlogin = true
SELECT rolname, rolsuper, rolbypassrls, rolcanlogin, rolinherit
FROM pg_roles
WHERE rolname = 'linkpulse_app';
*/

-- =============================================================================
-- SECTION 2: LEAST-PRIVILEGE GRANTS & REVOCATIONS (PROPOSED — NOT APPLIED)
-- =============================================================================
-- Two-role separation:
--   - postgres      : DDL owner & Alembic migrations ONLY.
--   - linkpulse_app : FastAPI runtime DML ONLY (no CREATE/ALTER/DROP/TRUNCATE).
--
-- Option 2B tightening:
--   linkpulse_app does NOT receive INSERT or UPDATE on public.click_events.
--   Click rows are inserted exclusively by resolve_and_record_click().

/*
-- Schema access (NO CREATE privilege on public)
GRANT USAGE ON SCHEMA public TO linkpulse_app;

-- Table DML grants
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.users     TO linkpulse_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.campaigns TO linkpulse_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.urls      TO linkpulse_app;
GRANT SELECT, DELETE                 ON TABLE public.click_events TO linkpulse_app;

-- Identity sequence grants (confirm exact names first via pg_get_serial_sequence)
-- SELECT pg_get_serial_sequence('public.users', 'id');
-- SELECT pg_get_serial_sequence('public.campaigns', 'id');
-- SELECT pg_get_serial_sequence('public.urls', 'id');
-- SELECT pg_get_serial_sequence('public.click_events', 'id');
GRANT USAGE, SELECT ON SEQUENCE
    public.users_id_seq,
    public.campaigns_id_seq,
    public.urls_id_seq
TO linkpulse_app;

-- Remove unnecessary SQL privileges (including TRUNCATE) from Supabase API roles.
-- Remember: RLS does NOT govern TRUNCATE; explicit REVOKE closes that gap.
REVOKE ALL ON TABLE
    public.users,
    public.campaigns,
    public.urls,
    public.click_events
FROM anon, authenticated;

REVOKE ALL ON SEQUENCE
    public.users_id_seq,
    public.campaigns_id_seq,
    public.urls_id_seq,
    public.click_events_id_seq
FROM anon, authenticated;
*/

-- =============================================================================
-- SECTION 3: ENABLE ROW LEVEL SECURITY (NEVER DISABLE RLS)
-- =============================================================================
-- User-reported live state (2026-12-29): rowsecurity = true on all 4 tables,
-- pg_policies = 0 rows. Statements below are idempotent target state.
-- FORCE ROW LEVEL SECURITY is intentionally omitted so owner/postgres DDL
-- operations and FK cascades are not disrupted.

ALTER TABLE public.users        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.urls         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.click_events ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- SECTION 4: OPTION 2A — AUTHENTICATED RLS POLICIES (PROPOSED — NOT APPLIED)
-- =============================================================================
-- Session context variables (set per transaction by FastAPI with is_local = true):
--   app.current_user_id : validated JWT sub (positive INTEGER as text)
--   app.auth_flow       : 'register' or 'login' (only in /auth/* routes)
--   app.login_email     : normalized lower(btrim(email)) (only in /auth/login)
--   app.register_email  : normalized lower(btrim(email)) (only in /auth/register)
--
-- NEVER use auth.uid(). NEVER interpolate values into SQL strings.
-- NULLIF(current_setting(..., true), '')::integer safely evaluates to NULL
-- (denying access) when the setting is missing or empty.

/*
-- -----------------------------------------------------------------------------
-- 4.1 Table: public.users
-- -----------------------------------------------------------------------------
-- SELECT: authenticated user sees only their own row; login route can look up
-- exactly one matching normalized email row; register route can only return
-- the newly inserted row matching app.register_email during INSERT ... RETURNING.
CREATE POLICY users_select_self_or_login
ON public.users
FOR SELECT
TO linkpulse_app
USING (
    id = NULLIF(pg_catalog.current_setting('app.current_user_id', true), '')::integer
    OR (
        pg_catalog.current_setting('app.auth_flow', true) = 'login'
        AND NULLIF(pg_catalog.current_setting('app.login_email', true), '') IS NOT NULL
        AND email = pg_catalog.lower(pg_catalog.btrim(pg_catalog.current_setting('app.login_email', true)))
    )
    OR (
        pg_catalog.current_setting('app.auth_flow', true) = 'register'
        AND NULLIF(pg_catalog.current_setting('app.register_email', true), '') IS NOT NULL
        AND email = pg_catalog.lower(pg_catalog.btrim(pg_catalog.current_setting('app.register_email', true)))
    )
);

-- INSERT: allowed only when backend explicitly marks transaction as register flow
-- and scopes app.register_email to the exact normalized email being inserted.
-- Email uniqueness across all accounts is enforced globally by uq_users_email
-- (backend must catch SQLSTATE 23505 -> HTTP 409).
CREATE POLICY users_insert_register
ON public.users
FOR INSERT
TO linkpulse_app
WITH CHECK (
    pg_catalog.current_setting('app.auth_flow', true) = 'register'
    AND NULLIF(pg_catalog.current_setting('app.register_email', true), '') IS NOT NULL
    AND email = pg_catalog.lower(pg_catalog.btrim(pg_catalog.current_setting('app.register_email', true)))
);

-- UPDATE: owner only (cannot change id to impersonate another user).
CREATE POLICY users_update_self
ON public.users
FOR UPDATE
TO linkpulse_app
USING (
    id = NULLIF(pg_catalog.current_setting('app.current_user_id', true), '')::integer
)
WITH CHECK (
    id = NULLIF(pg_catalog.current_setting('app.current_user_id', true), '')::integer
);

-- DELETE: owner only (triggers ON DELETE CASCADE on campaigns, urls, click_events).
CREATE POLICY users_delete_self
ON public.users
FOR DELETE
TO linkpulse_app
USING (
    id = NULLIF(pg_catalog.current_setting('app.current_user_id', true), '')::integer
);

-- -----------------------------------------------------------------------------
-- 4.2 Table: public.campaigns
-- Strictly owner-isolated across all 4 CRUD operations.
-- -----------------------------------------------------------------------------
CREATE POLICY campaigns_select_owner
ON public.campaigns
FOR SELECT
TO linkpulse_app
USING (
    user_id = NULLIF(pg_catalog.current_setting('app.current_user_id', true), '')::integer
);

CREATE POLICY campaigns_insert_owner
ON public.campaigns
FOR INSERT
TO linkpulse_app
WITH CHECK (
    user_id = NULLIF(pg_catalog.current_setting('app.current_user_id', true), '')::integer
);

CREATE POLICY campaigns_update_owner
ON public.campaigns
FOR UPDATE
TO linkpulse_app
USING (
    user_id = NULLIF(pg_catalog.current_setting('app.current_user_id', true), '')::integer
)
WITH CHECK (
    user_id = NULLIF(pg_catalog.current_setting('app.current_user_id', true), '')::integer
);

CREATE POLICY campaigns_delete_owner
ON public.campaigns
FOR DELETE
TO linkpulse_app
USING (
    user_id = NULLIF(pg_catalog.current_setting('app.current_user_id', true), '')::integer
);

-- -----------------------------------------------------------------------------
-- 4.3 Table: public.urls
-- Strictly owner-isolated. NO anonymous SELECT or UPDATE policy is granted on
-- public.urls because public redirects use resolve_and_record_click() (Option 2B).
-- Cross-user campaign assignment is additionally blocked by fk_urls_campaign_id_user_id.
-- Short code global uniqueness is enforced by uq_urls_short_code (SQLSTATE 23505).
-- Logical deactivation uses UPDATE is_active = false (no row deleted).
-- -----------------------------------------------------------------------------
CREATE POLICY urls_select_owner
ON public.urls
FOR SELECT
TO linkpulse_app
USING (
    user_id = NULLIF(pg_catalog.current_setting('app.current_user_id', true), '')::integer
);

CREATE POLICY urls_insert_owner
ON public.urls
FOR INSERT
TO linkpulse_app
WITH CHECK (
    user_id = NULLIF(pg_catalog.current_setting('app.current_user_id', true), '')::integer
);

CREATE POLICY urls_update_owner
ON public.urls
FOR UPDATE
TO linkpulse_app
USING (
    user_id = NULLIF(pg_catalog.current_setting('app.current_user_id', true), '')::integer
)
WITH CHECK (
    user_id = NULLIF(pg_catalog.current_setting('app.current_user_id', true), '')::integer
);

CREATE POLICY urls_delete_owner
ON public.urls
FOR DELETE
TO linkpulse_app
USING (
    user_id = NULLIF(pg_catalog.current_setting('app.current_user_id', true), '')::integer
);

-- -----------------------------------------------------------------------------
-- 4.4 Table: public.click_events
-- Owner can read (analytics) and hard-delete click events for their own URLs.
-- NO INSERT policy: inserts happen exclusively via resolve_and_record_click().
-- NO UPDATE policy: click analytics events are immutable.
-- -----------------------------------------------------------------------------
CREATE POLICY click_events_select_owner
ON public.click_events
FOR SELECT
TO linkpulse_app
USING (
    EXISTS (
        SELECT 1
        FROM public.urls u
        WHERE u.id = click_events.url_id
          AND u.user_id = NULLIF(pg_catalog.current_setting('app.current_user_id', true), '')::integer
    )
);

CREATE POLICY click_events_delete_owner
ON public.click_events
FOR DELETE
TO linkpulse_app
USING (
    EXISTS (
        SELECT 1
        FROM public.urls u
        WHERE u.id = click_events.url_id
          AND u.user_id = NULLIF(pg_catalog.current_setting('app.current_user_id', true), '')::integer
    )
);
*/

-- =============================================================================
-- SECTION 5: OPTION 2B — PUBLIC REDIRECT FUNCTION (PROPOSED — NOT APPLIED)
-- =============================================================================
-- Replaces any broad anonymous SELECT/UPDATE policy on urls and INSERT policy
-- on click_events. Performs validation, atomic click increment (FOR UPDATE row
-- lock fixes race condition on max_clicks), deactivation on expiry/limit, and
-- click_events insert in one atomic operation.
--
-- Return values:
--   ('ok', original_url)        -> FastAPI redirects 302
--   ('not_found', NULL)         -> FastAPI returns 404
--   ('inactive', NULL)          -> FastAPI returns 410
--   ('expired', NULL)           -> FastAPI MUST db.commit() then return 410
--   ('limit_reached', NULL)     -> FastAPI MUST db.commit() then return 410
--
-- IMPORTANT BACKEND NOTE:
--   Perform any external geo-IP lookup (ipapi.co) BEFORE calling this function
--   so no FOR UPDATE row lock is held during a 1.5s HTTP request.
--   Create this function as the table owner (postgres on Supabase).

/*
CREATE OR REPLACE FUNCTION public.resolve_and_record_click(
    p_short_code       text,
    p_browser          text DEFAULT 'Unknown',
    p_operating_system text DEFAULT 'Unknown',
    p_device           text DEFAULT 'Unknown',
    p_country          text DEFAULT 'Unknown',
    p_city             text DEFAULT 'Unknown',
    p_referrer         text DEFAULT NULL
)
RETURNS TABLE(status text, destination_url text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
    v_url public.urls%ROWTYPE;
BEGIN
    IF p_short_code IS NULL OR pg_catalog.btrim(p_short_code) = '' THEN
        RETURN QUERY SELECT 'not_found'::text, NULL::text;
        RETURN;
    END IF;

    -- Case-sensitive Base62 lookup with row lock to keep max_clicks atomic.
    SELECT *
    INTO v_url
    FROM public.urls
    WHERE short_code = p_short_code
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN QUERY SELECT 'not_found'::text, NULL::text;
        RETURN;
    END IF;

    IF NOT v_url.is_active THEN
        RETURN QUERY SELECT 'inactive'::text, NULL::text;
        RETURN;
    END IF;

    IF v_url.expires_at IS NOT NULL AND v_url.expires_at <= pg_catalog.now() THEN
        UPDATE public.urls
        SET is_active = false
        WHERE id = v_url.id;

        RETURN QUERY SELECT 'expired'::text, NULL::text;
        RETURN;
    END IF;

    IF v_url.max_clicks IS NOT NULL AND v_url.click_count >= v_url.max_clicks THEN
        UPDATE public.urls
        SET is_active = false
        WHERE id = v_url.id;

        RETURN QUERY SELECT 'limit_reached'::text, NULL::text;
        RETURN;
    END IF;

    UPDATE public.urls
    SET click_count = click_count + 1
    WHERE id = v_url.id;

    INSERT INTO public.click_events (
        url_id,
        browser,
        operating_system,
        device,
        country,
        city,
        referrer
    ) VALUES (
        v_url.id,
        pg_catalog.left(COALESCE(NULLIF(p_browser, ''), 'Unknown'), 100),
        pg_catalog.left(COALESCE(NULLIF(p_operating_system, ''), 'Unknown'), 100),
        pg_catalog.left(COALESCE(NULLIF(p_device, ''), 'Unknown'), 100),
        pg_catalog.left(COALESCE(NULLIF(p_country, ''), 'Unknown'), 100),
        pg_catalog.left(COALESCE(NULLIF(p_city, ''), 'Unknown'), 100),
        NULLIF(p_referrer, '')
    );

    RETURN QUERY SELECT 'ok'::text, v_url.original_url;
END;
$$;

-- PostgreSQL grants EXECUTE to PUBLIC by default on new functions — revoke first!
REVOKE ALL ON FUNCTION public.resolve_and_record_click(text, text, text, text, text, text, text)
    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.resolve_and_record_click(text, text, text, text, text, text, text)
    TO linkpulse_app;
*/

-- =============================================================================
-- SECTION 6: READ-ONLY VERIFICATION QUERIES (SAFE TO RUN ANYTIME)
-- =============================================================================
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('users', 'campaigns', 'urls', 'click_events')
ORDER BY tablename;

SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('users', 'campaigns', 'urls', 'click_events')
ORDER BY tablename, policyname;

SELECT current_user, rolsuper, rolbypassrls
FROM pg_roles
WHERE rolname = current_user;

-- Inspect SECURITY DEFINER function owner, search_path, and privileges (if created):
SELECT
    n.nspname AS schema_name,
    p.proname AS function_name,
    pg_get_userbyid(p.proowner) AS owner_role,
    p.prosecdef AS is_security_definer,
    p.proconfig AS function_config,
    p.proacl AS function_acl
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname = 'resolve_and_record_click';
