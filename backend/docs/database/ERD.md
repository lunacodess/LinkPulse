# LinkPulse — Entity Relationship Diagram (ERD)

> **Status:** Design finalized (PostgreSQL 17.12 / Supabase, V1). User-reported live Supabase state (2026-12-29): RLS is enabled on all 4 tables with `pg_policies = 0` rows. Proposed hybrid security policies (**Option 2A + Option 2B**) and `resolve_and_record_click()` are **not yet applied** — see [`RLS_POLICIES.sql`](./RLS_POLICIES.sql) and [`DATABASE.md`](./DATABASE.md). Constraints, indexes, and grants remain pending read-only verification via [`verify_supabase.sql`](./verify_supabase.sql).

![LinkPulse Database ERD](./ERD.png)

## Mermaid Source (`erDiagram`)

```mermaid
erDiagram
    USERS ||--o{ CAMPAIGNS : "creates"
    USERS ||--o{ URLS : "owns"
    CAMPAIGNS |o--o{ URLS : "groups (optional)"
    URLS ||--o{ CLICK_EVENTS : "records"

    USERS {
        int id PK "NOT NULL, IDENTITY"
        varchar(255) email UK "NOT NULL, CHECK lower and btrim"
        varchar(255) hashed_password "NOT NULL"
        timestamptz created_at "NOT NULL, DEFAULT now()"
        timestamptz updated_at "NOT NULL, DEFAULT now()"
    }

    CAMPAIGNS {
        int id PK "NOT NULL, IDENTITY, UK with user_id"
        int user_id FK "NOT NULL, CASCADE, UK with name and id"
        varchar(120) name "NOT NULL, UNIQUE(user_id, name), CHECK btrim not blank"
        text description "NULL"
        timestamptz created_at "NOT NULL, DEFAULT now()"
        timestamptz updated_at "NOT NULL, DEFAULT now()"
    }

    URLS {
        int id PK "NOT NULL, IDENTITY"
        int user_id FK "NOT NULL, CASCADE, composite FK with campaign_id"
        int campaign_id FK "NULL, SET NULL (campaign_id only)"
        text original_url "NOT NULL"
        varchar(20) short_code UK "NOT NULL, case-sensitive Base62"
        timestamptz created_at "NOT NULL, DEFAULT now()"
        timestamptz expires_at "NULL"
        int max_clicks "NULL, CHECK > 0"
        int click_count "NOT NULL, DEFAULT 0, CHECK >= 0"
        boolean is_active "NOT NULL, DEFAULT true"
    }

    CLICK_EVENTS {
        int id PK "NOT NULL, IDENTITY"
        int url_id FK "NOT NULL, CASCADE"
        timestamptz clicked_at "NOT NULL, DEFAULT now()"
        varchar(100) browser "NOT NULL, DEFAULT Unknown"
        varchar(100) operating_system "NOT NULL, DEFAULT Unknown"
        varchar(100) device "NOT NULL, DEFAULT Unknown"
        varchar(100) country "NOT NULL, DEFAULT Unknown"
        varchar(100) city "NOT NULL, DEFAULT Unknown"
        text referrer "NULL"
    }
```

## Relationships & Cardinalities Summary

| Relationship | Cardinality | Foreign Key & Delete Rule | Description |
|---|---|---|---|
| `USERS` → `CAMPAIGNS` | `1 : 0..N` | `campaigns.user_id → users.id` (`ON DELETE CASCADE`) | A user can create zero or many campaigns; each campaign belongs to exactly one user. Deleting a user deletes their campaigns. |
| `USERS` → `URLS` | `1 : 0..N` | `urls.user_id → users.id` (`ON DELETE CASCADE`) | A user can own zero or many shortened URLs; each URL has exactly one owner. Deleting a user deletes their URLs. |
| `CAMPAIGNS` → `URLS` | `0..1 : 0..N` | `(urls.campaign_id, urls.user_id) → (campaigns.id, campaigns.user_id)` (`ON DELETE SET NULL (campaign_id)`) | **Optional** grouping: a URL may belong to 0 or 1 campaign, and a campaign can group 0 or many URLs. The composite FK guarantees the campaign belongs to the **same user** as the URL. Deleting a campaign keeps the URLs and sets only `campaign_id` to `NULL` (`user_id` remains untouched). |
| `URLS` → `CLICK_EVENTS` | `1 : 0..N` | `click_events.url_id → urls.id` (`ON DELETE CASCADE`) | A URL records zero or many click analytics events. Hard-deleting a URL deletes its click history; logical deactivation (`is_active = false`) deletes **no** data. |

## Security Note (Hybrid Architecture: Option 2A + Option 2B)

- **Authentication:** Custom FastAPI JWT (`HS256`, `INTEGER sub`) + `bcrypt`. **No Supabase Auth** (`auth.uid()` is never used).
- **Current verified/reported state:** User reported `rowsecurity = true` on all 4 tables and `pg_policies = 0` rows on Supabase (2026-12-29). Exact grants, role attributes, constraints, and indexes are pending verification via [`verify_supabase.sql`](./verify_supabase.sql).
- **Proposed target state (NOT YET APPLIED):**
  - **Option 2A (Authenticated CRUD):** Dedicated least-privilege runtime role `linkpulse_app` (`NOSUPERUSER`, `NOBYPASSRLS`) with owner-scoped RLS policies reading transaction-local context (`set_config(..., true)`).
  - **Option 2B (Public Redirects):** `SECURITY DEFINER` function `public.resolve_and_record_click()` handles unauthenticated redirects atomically, so **no** anonymous `SELECT`/`UPDATE` policy is needed on `urls` and **no** `INSERT` policy is needed on `click_events`.
  - See [`RLS_POLICIES.sql`](./RLS_POLICIES.sql), [`test_rls_isolation.sql`](./test_rls_isolation.sql), and [`DATABASE.md`](./DATABASE.md).

## Notation Key

- **PK** — Primary Key
- **FK** — Foreign Key
- **UK** — Unique Key / Constraint
- `||--o{` — One (mandatory) to zero or many
- `|o--o{` — Zero or one (optional) to zero or many
