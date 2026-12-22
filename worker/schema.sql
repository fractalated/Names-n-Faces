-- Local/dev bootstrap only. Production schema evolves via worker/migrations/*.sql
-- (applied with `wrangler d1 migrations apply`) — do not run this file against a
-- live/production database, since the DROP TABLE statements below discard data.

DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS deck_sources;
DROP TABLE IF EXISTS deck_entries;
DROP TABLE IF EXISTS decks;
DROP TABLE IF EXISTS master_students;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  is_admin      INTEGER NOT NULL DEFAULT 0,
  is_approved   INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL
);

CREATE TABLE master_students (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  name_key      TEXT NOT NULL,
  disambiguator TEXT,
  photo_key     TEXT,
  grade         INTEGER,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);
CREATE INDEX idx_master_students_name_key ON master_students(name_key);

CREATE TABLE decks (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL,
  label      TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  is_combined INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_decks_user ON decks(user_id);

-- Which of the same user's decks a combined deck (is_combined = 1) draws
-- its students from, live. A combined deck has no deck_entries of its own.
CREATE TABLE deck_sources (
  deck_id        TEXT NOT NULL,
  source_deck_id TEXT NOT NULL,
  PRIMARY KEY (deck_id, source_deck_id)
);
CREATE INDEX idx_deck_sources_source ON deck_sources(source_deck_id);

CREATE TABLE deck_entries (
  id                TEXT PRIMARY KEY,
  deck_id           TEXT NOT NULL,
  raw_name_text     TEXT NOT NULL,
  master_student_id TEXT,
  created_at        INTEGER NOT NULL
);
CREATE INDEX idx_deck_entries_deck ON deck_entries(deck_id);
CREATE INDEX idx_deck_entries_master_student ON deck_entries(master_student_id);

CREATE TABLE sessions (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL,
  remember     INTEGER NOT NULL DEFAULT 0,
  created_at   INTEGER NOT NULL,
  last_used_at INTEGER NOT NULL,
  expires_at   INTEGER NOT NULL
);
CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_expires ON sessions(expires_at);
