-- =============================================================================
-- LinkPulse — RLS & Integrity Isolation Test Script (Fictional Alice & Bob)
-- Architecture: Hybrid Option 2A (JWT context + RLS) + Option 2B (SECURITY DEFINER)
-- Status      : PREPARED — NOT YET EXECUTED
-- =============================================================================
-- SAFETY RULES:
--   1. Run ONLY on a DISPOSABLE test database AFTER schema.sql AND the
--      proposed statements in RLS_POLICIES.sql have been applied.
--   2. NEVER run this script against production data.
--   3. Everything runs inside BEGIN; ... ROLLBACK; so zero rows are persisted.
--   4. Uses strictly fictional accounts (alice@example.test, bob@example.test).
--   5. Raises an exception immediately on any failed assertion.
-- =============================================================================

BEGIN;

-- Execute as the non-privileged runtime role (NOT postgres / owner!).
SET LOCAL ROLE linkpulse_app;

-- -----------------------------------------------------------------------------
-- TEST 1: Confirm runtime role cannot bypass RLS
-- -----------------------------------------------------------------------------
DO $$
DECLARE
    v_super boolean;
    v_bypass boolean;
BEGIN
    SELECT rolsuper, rolbypassrls INTO v_super, v_bypass
    FROM pg_roles WHERE rolname = current_user;

    IF current_user <> 'linkpulse_app' OR v_super OR v_bypass THEN
        RAISE EXCEPTION 'TEST 1 FAILED: unexpected role privileges for % (super=%, bypass=%)',
            current_user, v_super, v_bypass;
    END IF;
    RAISE NOTICE 'TEST 1 PASSED: active role is linkpulse_app (NOSUPERUSER, NOBYPASSRLS)';
END $$;

-- -----------------------------------------------------------------------------
-- TEST 2: With NO RLS context set, all 4 tables return 0 rows
-- -----------------------------------------------------------------------------
DO $$
DECLARE
    v_cnt integer;
BEGIN
    PERFORM set_config('app.current_user_id', '', true);
    PERFORM set_config('app.auth_flow', '', true);
    PERFORM set_config('app.login_email', '', true);
    PERFORM set_config('app.register_email', '', true);

    SELECT COUNT(*) INTO v_cnt FROM public.users;
    IF v_cnt <> 0 THEN RAISE EXCEPTION 'TEST 2 FAILED: users visible without context (%)', v_cnt; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.campaigns;
    IF v_cnt <> 0 THEN RAISE EXCEPTION 'TEST 2 FAILED: campaigns visible without context (%)', v_cnt; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.urls;
    IF v_cnt <> 0 THEN RAISE EXCEPTION 'TEST 2 FAILED: urls visible without context (%)', v_cnt; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.click_events;
    IF v_cnt <> 0 THEN RAISE EXCEPTION 'TEST 2 FAILED: click_events visible without context (%)', v_cnt; END IF;

    RAISE NOTICE 'TEST 2 PASSED: 0 rows visible without context';
END $$;

-- -----------------------------------------------------------------------------
-- TEST 3–14: Alice vs Bob Isolation, Constraints, Redirects & Deletes
-- -----------------------------------------------------------------------------
DO $$
DECLARE
    v_alice_id      integer;
    v_bob_id        integer;
    v_alice_camp_id integer;
    v_bob_camp_id   integer;
    v_alice_url_id  integer;
    v_exp_url_id    integer;
    v_lim_url_id    integer;
    v_cnt           integer;
    v_status        text;
    v_dest          text;
    v_is_active     boolean;
    v_camp_after    integer;
    v_user_after    integer;
    v_failed        boolean;
BEGIN
    -- Register Alice & Bob (auth_flow = 'register', scoped app.register_email)
    PERFORM set_config('app.auth_flow', 'register', true);
    PERFORM set_config('app.register_email', 'alice@example.test', true);
    INSERT INTO public.users (email, hashed_password)
    VALUES ('alice@example.test', 'fake-bcrypt-hash-alice')
    RETURNING id INTO v_alice_id;

    -- Confirm register_email scopes SELECT strictly to Alice (cannot see Bob yet)
    SELECT COUNT(*) INTO v_cnt FROM public.users;
    IF v_cnt <> 1 THEN RAISE EXCEPTION 'TEST 2b FAILED: register flow saw % users (expected 1)', v_cnt; END IF;

    PERFORM set_config('app.register_email', 'bob@example.test', true);
    INSERT INTO public.users (email, hashed_password)
    VALUES ('bob@example.test', 'fake-bcrypt-hash-bob')
    RETURNING id INTO v_bob_id;

    -- TEST 2c: Register flow for Bob cannot return Alice or insert a mismatched email
    SELECT COUNT(*) INTO v_cnt FROM public.users WHERE email = 'alice@example.test';
    IF v_cnt <> 0 THEN RAISE EXCEPTION 'TEST 2c FAILED: register flow for Bob saw Alice'; END IF;

    v_failed := false;
    BEGIN
        INSERT INTO public.users (email, hashed_password)
        VALUES ('mallory@example.test', 'fake-hash-mallory')
        RETURNING id INTO v_cnt;
    EXCEPTION WHEN insufficient_privilege THEN
        v_failed := true;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'TEST 2d FAILED: mismatched register_email was allowed'; END IF;

    -- TEST 3: Email CHECK constraints (uppercase / ASCII spaces rejected)
    PERFORM set_config('app.register_email', 'upper@example.test', true);
    v_failed := false;
    BEGIN
        INSERT INTO public.users (email, hashed_password)
        VALUES ('Upper@example.test', 'fake-hash');
    EXCEPTION WHEN check_violation THEN
        v_failed := true;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'TEST 3a FAILED: uppercase email was allowed'; END IF;

    PERFORM set_config('app.register_email', 'space@example.test', true);
    v_failed := false;
    BEGIN
        INSERT INTO public.users (email, hashed_password)
        VALUES (' space@example.test ', 'fake-hash');
    EXCEPTION WHEN check_violation THEN
        v_failed := true;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'TEST 3b FAILED: space-padded email was allowed'; END IF;

    -- TEST 4: Duplicate email rejected globally even under RLS
    PERFORM set_config('app.register_email', 'alice@example.test', true);
    v_failed := false;
    BEGIN
        INSERT INTO public.users (email, hashed_password)
        VALUES ('alice@example.test', 'fake-hash-2');
    EXCEPTION WHEN unique_violation THEN
        v_failed := true;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'TEST 4 FAILED: duplicate email was allowed'; END IF;
    RAISE NOTICE 'TEST 3-4 PASSED: email CHECK and global UNIQUE enforced';

    -- TEST 5: Login flow sees ONLY the single requested email row
    PERFORM set_config('app.register_email', '', true);
    PERFORM set_config('app.auth_flow', 'login', true);
    PERFORM set_config('app.login_email', '  ALICE@Example.TEST  ', true);
    SELECT COUNT(*) INTO v_cnt FROM public.users;
    IF v_cnt <> 1 THEN RAISE EXCEPTION 'TEST 5 FAILED: login flow saw % users (expected 1)', v_cnt; END IF;
    RAISE NOTICE 'TEST 5 PASSED: login flow scoped strictly to matching email';

    -- Clear auth flow flags and act as Alice
    PERFORM set_config('app.auth_flow', '', true);
    PERFORM set_config('app.login_email', '', true);
    PERFORM set_config('app.register_email', '', true);
    PERFORM set_config('app.current_user_id', v_alice_id::text, true);

    INSERT INTO public.campaigns (user_id, name, description)
    VALUES (v_alice_id, 'Launch', 'Alice campaign')
    RETURNING id INTO v_alice_camp_id;

    INSERT INTO public.urls (user_id, campaign_id, original_url, short_code)
    VALUES (v_alice_id, v_alice_camp_id, 'https://example.com/alice', 'Promo2026')
    RETURNING id INTO v_alice_url_id;

    -- Expired URL & max_clicks=1 URL for redirect tests
    INSERT INTO public.urls (user_id, original_url, short_code, expires_at)
    VALUES (v_alice_id, 'https://example.com/expired', 'Exp2026', now() - interval '1 hour')
    RETURNING id INTO v_exp_url_id;

    INSERT INTO public.urls (user_id, original_url, short_code, max_clicks)
    VALUES (v_alice_id, 'https://example.com/limit', 'Lim2026', 1)
    RETURNING id INTO v_lim_url_id;

    -- TEST 6: Blank campaign name rejected
    v_failed := false;
    BEGIN
        INSERT INTO public.campaigns (user_id, name) VALUES (v_alice_id, '   ');
    EXCEPTION WHEN check_violation THEN
        v_failed := true;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'TEST 6 FAILED: blank campaign name allowed'; END IF;

    -- Switch context to Bob
    PERFORM set_config('app.current_user_id', v_bob_id::text, true);

    -- Bob can reuse the SAME campaign name ('Launch') and lowercase Base62 alias ('promo2026')
    INSERT INTO public.campaigns (user_id, name)
    VALUES (v_bob_id, 'Launch')
    RETURNING id INTO v_bob_camp_id;

    INSERT INTO public.urls (user_id, campaign_id, original_url, short_code)
    VALUES (v_bob_id, v_bob_camp_id, 'https://example.com/bob', 'promo2026');

    -- TEST 7: Base62 global collision ('Promo2026' belongs to Alice) rejected
    v_failed := false;
    BEGIN
        INSERT INTO public.urls (user_id, original_url, short_code)
        VALUES (v_bob_id, 'https://example.com/steal', 'Promo2026');
    EXCEPTION WHEN unique_violation THEN
        v_failed := true;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'TEST 7 FAILED: duplicate short_code allowed'; END IF;
    RAISE NOTICE 'TEST 6-7 PASSED: blank campaign name blocked, Base62 case-sensitivity & global UNIQUE verified';

    -- TEST 8: Bob CANNOT see, update, or delete Alice's rows (even without WHERE user_id)
    SELECT COUNT(*) INTO v_cnt FROM public.users WHERE id = v_alice_id;
    IF v_cnt <> 0 THEN RAISE EXCEPTION 'TEST 8a FAILED: Bob saw Alice user row'; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.campaigns WHERE id = v_alice_camp_id;
    IF v_cnt <> 0 THEN RAISE EXCEPTION 'TEST 8b FAILED: Bob saw Alice campaign'; END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.urls WHERE id = v_alice_url_id;
    IF v_cnt <> 0 THEN RAISE EXCEPTION 'TEST 8c FAILED: Bob saw Alice URL'; END IF;

    UPDATE public.urls SET original_url = 'https://evil.test' WHERE id = v_alice_url_id;
    GET DIAGNOSTICS v_cnt = ROW_COUNT;
    IF v_cnt <> 0 THEN RAISE EXCEPTION 'TEST 8d FAILED: Bob updated Alice URL'; END IF;

    DELETE FROM public.campaigns WHERE id = v_alice_camp_id;
    GET DIAGNOSTICS v_cnt = ROW_COUNT;
    IF v_cnt <> 0 THEN RAISE EXCEPTION 'TEST 8e FAILED: Bob deleted Alice campaign'; END IF;

    -- TEST 9: Bob CANNOT insert a URL claiming Alice's user_id (RLS)
    v_failed := false;
    BEGIN
        INSERT INTO public.urls (user_id, original_url, short_code)
        VALUES (v_alice_id, 'https://evil.test', 'Spoof01');
    EXCEPTION WHEN insufficient_privilege THEN
        v_failed := true;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'TEST 9 FAILED: Bob spoofed Alice user_id'; END IF;

    -- TEST 10: Bob CANNOT attach Alice's campaign to Bob's URL (composite FK)
    v_failed := false;
    BEGIN
        INSERT INTO public.urls (user_id, campaign_id, original_url, short_code)
        VALUES (v_bob_id, v_alice_camp_id, 'https://example.com/cross', 'Cross01');
    EXCEPTION WHEN foreign_key_violation THEN
        v_failed := true;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'TEST 10 FAILED: cross-user campaign_id allowed'; END IF;
    RAISE NOTICE 'TEST 8-10 PASSED: Alice/Bob isolation and composite FK enforced';

    -- TEST 11: Public redirect function works with NO user context (Option 2B)
    PERFORM set_config('app.current_user_id', '', true);
    PERFORM set_config('app.auth_flow', '', true);
    PERFORM set_config('app.login_email', '', true);
    PERFORM set_config('app.register_email', '', true);

    SELECT status, destination_url INTO v_status, v_dest
    FROM public.resolve_and_record_click(
        'Promo2026',
        pg_catalog.repeat('X', 150), -- verifies truncation to 100 chars
        'Windows',
        'Desktop',
        'Algeria',
        'Algiers',
        'https://referrer.example.test'
    );
    IF v_status <> 'ok' OR v_dest <> 'https://example.com/alice' THEN
        RAISE EXCEPTION 'TEST 11a FAILED: redirect returned (%, %)', v_status, v_dest;
    END IF;

    -- Case-sensitive Base62 redirect: lowercase 'promo2026' resolves to Bob
    SELECT status, destination_url INTO v_status, v_dest
    FROM public.resolve_and_record_click('promo2026');
    IF v_status <> 'ok' OR v_dest <> 'https://example.com/bob' THEN
        RAISE EXCEPTION 'TEST 11b FAILED: lowercase Base62 redirect returned (%, %)', v_status, v_dest;
    END IF;

    -- Non-existent code
    SELECT status INTO v_status FROM public.resolve_and_record_click('DoesNotExist123');
    IF v_status <> 'not_found' THEN
        RAISE EXCEPTION 'TEST 11c FAILED: unknown code returned %', v_status;
    END IF;

    -- Expired URL (first call deactivates -> 'expired', second call -> 'inactive')
    SELECT status INTO v_status FROM public.resolve_and_record_click('Exp2026');
    IF v_status <> 'expired' THEN
        RAISE EXCEPTION 'TEST 11d FAILED: expired URL returned %', v_status;
    END IF;
    SELECT status INTO v_status FROM public.resolve_and_record_click('Exp2026');
    IF v_status <> 'inactive' THEN
        RAISE EXCEPTION 'TEST 11e FAILED: deactivated URL returned %', v_status;
    END IF;

    -- max_clicks=1: first click ok, second click limit_reached
    SELECT status INTO v_status FROM public.resolve_and_record_click('Lim2026');
    IF v_status <> 'ok' THEN RAISE EXCEPTION 'TEST 11f FAILED: first click returned %', v_status; END IF;
    SELECT status INTO v_status FROM public.resolve_and_record_click('Lim2026');
    IF v_status <> 'limit_reached' THEN RAISE EXCEPTION 'TEST 11g FAILED: second click returned %', v_status; END IF;

    -- TEST 12: Direct INSERT into click_events is blocked for linkpulse_app
    v_failed := false;
    BEGIN
        INSERT INTO public.click_events (url_id) VALUES (v_alice_url_id);
    EXCEPTION WHEN insufficient_privilege THEN
        v_failed := true;
    END;
    IF NOT v_failed THEN RAISE EXCEPTION 'TEST 12 FAILED: direct click_events insert allowed'; END IF;
    RAISE NOTICE 'TEST 11-12 PASSED: public redirect, expiry, click limit, truncation & direct-insert block verified';

    -- TEST 13: Alice sees click event (with 100-char truncation), Bob sees 0 click events
    PERFORM set_config('app.current_user_id', v_alice_id::text, true);
    SELECT COUNT(*) INTO v_cnt
    FROM public.click_events
    WHERE url_id = v_alice_url_id AND pg_catalog.char_length(browser) = 100;
    IF v_cnt <> 1 THEN RAISE EXCEPTION 'TEST 13a FAILED: Alice saw % truncated click events', v_cnt; END IF;

    SELECT is_active INTO v_is_active FROM public.urls WHERE id = v_exp_url_id;
    IF v_is_active THEN RAISE EXCEPTION 'TEST 13b FAILED: expired URL stayed active'; END IF;

    PERFORM set_config('app.current_user_id', v_bob_id::text, true);
    SELECT COUNT(*) INTO v_cnt FROM public.click_events WHERE url_id = v_alice_url_id;
    IF v_cnt <> 0 THEN RAISE EXCEPTION 'TEST 13c FAILED: Bob saw Alice click events'; END IF;

    -- TEST 14: Deleting Alice's campaign sets ONLY campaign_id to NULL (user_id & clicks preserved)
    PERFORM set_config('app.current_user_id', v_alice_id::text, true);
    DELETE FROM public.campaigns WHERE id = v_alice_camp_id;

    SELECT campaign_id, user_id INTO v_camp_after, v_user_after
    FROM public.urls WHERE id = v_alice_url_id;
    IF v_camp_after IS NOT NULL OR v_user_after <> v_alice_id THEN
        RAISE EXCEPTION 'TEST 14a FAILED: campaign_id=%, user_id=%', v_camp_after, v_user_after;
    END IF;

    SELECT COUNT(*) INTO v_cnt FROM public.click_events WHERE url_id = v_alice_url_id;
    IF v_cnt <> 1 THEN RAISE EXCEPTION 'TEST 14b FAILED: click event was lost after campaign delete (%)', v_cnt; END IF;
    RAISE NOTICE 'TEST 13-14 PASSED: click_events isolation and ON DELETE SET NULL (campaign_id) verified';

    -- TEST 15: Clearing context simulates pooled connection reuse -> 0 rows visible
    PERFORM set_config('app.current_user_id', '', true);
    PERFORM set_config('app.auth_flow', '', true);
    PERFORM set_config('app.login_email', '', true);
    PERFORM set_config('app.register_email', '', true);
    SELECT COUNT(*) INTO v_cnt FROM public.urls;
    IF v_cnt <> 0 THEN RAISE EXCEPTION 'TEST 15 FAILED: URLs leaked after clearing context'; END IF;
    RAISE NOTICE 'TEST 15 PASSED: zero leakage after clearing transaction context';
END $$;

-- -----------------------------------------------------------------------------
-- TEST 16: Confirm Supabase anon role is blocked on tables and function
-- -----------------------------------------------------------------------------
RESET ROLE;
SET LOCAL ROLE anon;

DO $$
DECLARE
    v_failed boolean := false;
BEGIN
    BEGIN
        PERFORM 1 FROM public.users LIMIT 1;
    EXCEPTION WHEN insufficient_privilege THEN
        v_failed := true;
    END;
    IF NOT v_failed THEN
        RAISE NOTICE 'NOTE: anon received no permission error — verify RLS returns 0 rows and consider REVOKE ALL.';
    END IF;

    v_failed := false;
    BEGIN
        PERFORM * FROM public.resolve_and_record_click('Promo2026');
    EXCEPTION WHEN insufficient_privilege THEN
        v_failed := true;
    END;
    IF NOT v_failed THEN
        RAISE EXCEPTION 'TEST 16 FAILED: anon executed resolve_and_record_click()';
    END IF;
    RAISE NOTICE 'TEST 16 PASSED: anon blocked from resolve_and_record_click()';
END $$;

ROLLBACK;
