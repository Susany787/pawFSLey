CREATE TABLE accounts (
  id TEXT PRIMARY KEY NOT NULL,
  username TEXT NOT NULL COLLATE NOCASE UNIQUE
    CHECK(length(username) BETWEEN 2 AND 16 AND username NOT GLOB '*[^a-zA-Z0-9_-]*'),
  verifier TEXT NOT NULL CHECK(length(verifier) = 64)
);
CREATE TABLE sessions (
  digest TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
);
CREATE INDEX sessions_expiry ON sessions(expires);
CREATE INDEX sessions_owner ON sessions(account_id);
CREATE TABLE auth_limits (
  subject TEXT PRIMARY KEY NOT NULL,
  attempts INTEGER NOT NULL CHECK(attempts > 0),
  expires INTEGER NOT NULL
);
CREATE INDEX limits_expiry ON auth_limits(expires);
CREATE TABLE profiles (
  account_id TEXT PRIMARY KEY NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  nickname TEXT NOT NULL CHECK(length(nickname) BETWEEN 1 AND 16),
  gender TEXT NOT NULL CHECK(gender IN ('girl','boy'))
);
CREATE TABLE story_runs (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL UNIQUE REFERENCES profiles(account_id) ON DELETE CASCADE,
  page INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 0,
  event_id TEXT,
  CHECK ((page = 0 AND revision = 0 AND event_id IS NULL)
      OR (page = 1 AND revision = 1 AND event_id IS NOT NULL))
);
