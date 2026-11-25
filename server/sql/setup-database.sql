-- BaruLab: one-time database setup. Run as the PostgreSQL superuser:
--   psql -U postgres -f sql/setup-database.sql
-- Change both passwords before running, and put them in server/.env.
--
-- Two roles = least privilege:
--   barulab_owner : owns the schema, used ONLY for migrations
--   barulab_app   : used by the running website; cannot change the schema,
--                   and cannot UPDATE/DELETE audit log rows (see migration)

CREATE ROLE barulab_owner LOGIN PASSWORD 'CHANGE_ME_owner_password';
CREATE ROLE barulab_app   LOGIN PASSWORD 'CHANGE_ME_app_password';

CREATE DATABASE barulab OWNER barulab_owner ENCODING 'UTF8';
REVOKE ALL ON DATABASE barulab FROM PUBLIC;
GRANT CONNECT ON DATABASE barulab TO barulab_app;

\connect barulab

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
ALTER SCHEMA public OWNER TO barulab_owner;
GRANT USAGE ON SCHEMA public TO barulab_app;

-- Tables created later by migrations (as barulab_owner) are usable by the app
ALTER DEFAULT PRIVILEGES FOR ROLE barulab_owner IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO barulab_app;
ALTER DEFAULT PRIVILEGES FOR ROLE barulab_owner IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO barulab_app;
