-- =============================================================================
-- LinkPulse — Read-Only Supabase Verification Script
-- Purpose : Inspect the LIVE PostgreSQL schema, constraints, indexes, RLS,
--           policies, role privileges, and data integrity WITHOUT modifying
--           anything and WITHOUT printing real user emails or secrets.
-- Usage   : Run individual sections in Supabase SQL Editor and review outputs.
-- Safety  : 100% READ-ONLY (SELECT and SHOW only). Zero DDL/DML mutations.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. PostgreSQL Version & Collation
-- Expected: PostgreSQL 15+ (17.12 reported previously) and case-sensitive collation.
-- -----------------------------------------------------------------------------
SELECT version();
SHOW lc_collate;

-- -----------------------------------------------------------------------------
-- 2. Existing Tables in Schema public (including alembic_version if present)
-- Expected after schema.sql: campaigns, click_events, urls, users.
-- -----------------------------------------------------------------------------
SELECT table_name, table_type
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

-- -----------------------------------------------------------------------------
-- 3. Columns, Data Types, Nullability, and Defaults
-- Expected counts: users=5, campaigns=6, urls=10, click_events=9.
-- -----------------------------------------------------------------------------
SELECT
    table_name,
    ordinal_position,
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('users', 'campaigns', 'urls', 'click_events')
ORDER BY table_name, ordinal_position;

-- -----------------------------------------------------------------------------
-- 4. Constraints (PK, FK + ON DELETE rules, UNIQUE, CHECK)
-- Look specifically for:
--   - fk_urls_campaign_id_user_id ... ON DELETE SET NULL (campaign_id)
--   - ck_users_email_lowercase, ck_users_email_trimmed
--   - ck_campaigns_name_not_blank
--   - ck_urls_max_clicks_positive, ck_urls_click_count_non_negative
-- -----------------------------------------------------------------------------
SELECT
    conrelid::regclass AS table_name,
    conname AS constraint_name,
    CASE contype
        WHEN 'p' THEN 'PRIMARY KEY'
        WHEN 'f' THEN 'FOREIGN KEY'
        WHEN 'u' THEN 'UNIQUE'
        WHEN 'c' THEN 'CHECK'
        ELSE contype::text
    END AS constraint_type,
    pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE connamespace = 'public'::regnamespace
  AND conrelid::regclass::text IN ('users', 'campaigns', 'urls', 'click_events')
ORDER BY table_name, constraint_type, constraint_name;

-- -----------------------------------------------------------------------------
-- 5. Indexes (verify 3 manual composite indexes + no redundant duplicates)
-- Expected manual indexes:
--   - ix_urls_user_id_created_at
--   - ix_urls_campaign_id_user_id
--   - ix_click_events_url_id_clicked_at
-- -----------------------------------------------------------------------------
SELECT
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('users', 'campaigns', 'urls', 'click_events')
ORDER BY tablename, indexname;

-- -----------------------------------------------------------------------------
-- 6. Row Level Security (RLS) Status
-- Expected: rowsecurity = true on all 4 tables.
-- -----------------------------------------------------------------------------
SELECT
    tablename,
    rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('users', 'campaigns', 'urls', 'click_events')
ORDER BY tablename;

-- -----------------------------------------------------------------------------
-- 7. Active RLS Policies
-- Expected for V1 default-deny: 0 rows.
-- -----------------------------------------------------------------------------
SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('users', 'campaigns', 'urls', 'click_events')
ORDER BY tablename, policyname;

-- -----------------------------------------------------------------------------
-- 8. Connection Role Privileges (for FastAPI / Alembic compatibility)
-- Expected for Supabase postgres role: rolbypassrls = true.
-- -----------------------------------------------------------------------------
SELECT
    current_user,
    rolsuper,
    rolbypassrls
FROM pg_roles
WHERE rolname = current_user;

-- -----------------------------------------------------------------------------
-- 9. Table Grants for anon / authenticated (optional security audit)
-- -----------------------------------------------------------------------------
SELECT
    table_name,
    grantee,
    privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('users', 'campaigns', 'urls', 'click_events')
  AND grantee IN ('anon', 'authenticated')
ORDER BY table_name, grantee, privilege_type;

-- -----------------------------------------------------------------------------
-- 10. Summary Overview (table existence, RLS, column/constraint/index counts)
-- -----------------------------------------------------------------------------
SELECT
    t.tablename,
    t.rowsecurity,
    (SELECT COUNT(*) FROM information_schema.columns c
     WHERE c.table_schema = 'public' AND c.table_name = t.tablename) AS columns_count,
    (SELECT COUNT(*) FROM pg_constraint con
     WHERE con.connamespace = 'public'::regnamespace
       AND con.conrelid = ('public.' || quote_ident(t.tablename))::regclass) AS constraints_count,
    (SELECT COUNT(*) FROM pg_indexes i
     WHERE i.schemaname = 'public' AND i.tablename = t.tablename) AS indexes_count
FROM pg_tables t
WHERE t.schemaname = 'public'
ORDER BY t.tablename;

-- -----------------------------------------------------------------------------
-- 11. Data Integrity Checks (counts ONLY — run ONLY after tables exist!)
-- Never prints real user emails or personal data.
-- -----------------------------------------------------------------------------
SELECT
    COUNT(*) AS duplicate_email_groups
FROM (
    SELECT lower(btrim(email))
    FROM public.users
    GROUP BY lower(btrim(email))
    HAVING COUNT(*) > 1
) d;

SELECT
    COUNT(*) FILTER (WHERE email <> lower(email)) AS uppercase_emails,
    COUNT(*) FILTER (WHERE email <> btrim(email)) AS ascii_space_padded_emails,
    COUNT(*) FILTER (WHERE email ~ '^\s|\s$') AS unicode_or_control_padded_emails
FROM public.users;

SELECT
    COUNT(*) FILTER (WHERE btrim(name) = '') AS blank_campaign_names
FROM public.campaigns;

SELECT
    COUNT(*) FILTER (WHERE max_clicks IS NOT NULL AND max_clicks <= 0) AS invalid_max_clicks,
    COUNT(*) FILTER (WHERE click_count IS NULL OR click_count < 0) AS invalid_click_count,
    COUNT(*) FILTER (WHERE is_active IS NULL) AS null_is_active
FROM public.urls;
