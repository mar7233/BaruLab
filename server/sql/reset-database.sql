-- BaruLab: CLEAN RESET of the database (all users, sessions, requests,
-- uploads metadata and audit log are deleted; the two roles are kept).
-- Run as the PostgreSQL superuser:
--   psql -U postgres -h localhost -f sql/reset-database.sql
--
-- Why a full DROP instead of DELETE?
--   audit_logs is append-only (a trigger blocks UPDATE/DELETE/TRUNCATE), so the
--   application itself can never erase history. Only the database superuser can
--   start over, and only by recreating the whole database. That is intentional.

\set ON_ERROR_STOP on

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'barulab_owner')
     OR NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'barulab_app') THEN
    RAISE EXCEPTION 'Roles barulab_owner / barulab_app not found. Run sql/setup-database.sql first.';
  END IF;
END $$;

-- Closes open connections (e.g. a running API server) and drops the database
DROP DATABASE IF EXISTS barulab WITH (FORCE);

CREATE DATABASE barulab OWNER barulab_owner ENCODING 'UTF8';
REVOKE ALL ON DATABASE barulab FROM PUBLIC;
GRANT CONNECT ON DATABASE barulab TO barulab_app;

\connect barulab

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
ALTER SCHEMA public OWNER TO barulab_owner;
GRANT USAGE ON SCHEMA public TO barulab_app;

ALTER DEFAULT PRIVILEGES FOR ROLE barulab_owner IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO barulab_app;
ALTER DEFAULT PRIVILEGES FOR ROLE barulab_owner IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO barulab_app;

\echo 'barulab database recreated (empty). Next: npm run db:migrate && npm run db:seed'
