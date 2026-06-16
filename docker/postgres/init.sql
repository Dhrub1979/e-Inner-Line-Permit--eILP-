-- =============================================================================
-- e-ILP — PostgreSQL initialization script
-- Runs automatically on FIRST container start (empty data volume) and enables
-- the extensions the application relies on. All statements are idempotent.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;      -- pgvector
CREATE EXTENSION IF NOT EXISTS btree_gin;
