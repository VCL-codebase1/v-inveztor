#!/bin/sh
set -eu

psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --set ON_ERROR_STOP=1 <<'SQL'
\getenv migrator_password MIGRATOR_DB_PASSWORD
\getenv api_password API_DB_PASSWORD
BEGIN;
CREATE ROLE inveztor_migrator LOGIN PASSWORD :'migrator_password';
CREATE ROLE inveztor_app LOGIN PASSWORD :'api_password';
REVOKE CONNECT, TEMPORARY ON DATABASE inveztor FROM PUBLIC;
GRANT CONNECT ON DATABASE inveztor TO inveztor_migrator, inveztor_app;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO inveztor_migrator;
GRANT USAGE ON SCHEMA public TO inveztor_app;
COMMIT;
SQL
