CREATE TABLE gameplay_state (
  account_id TEXT PRIMARY KEY NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL DEFAULT 0 CHECK(revision >= 0),
  updated_at INTEGER NOT NULL
);

CREATE TABLE level_checkpoints (
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  level_id INTEGER NOT NULL CHECK(level_id BETWEEN 1 AND 10),
  phase_index INTEGER NOT NULL DEFAULT 0 CHECK(phase_index BETWEEN 0 AND 20),
  highest_step_index INTEGER NOT NULL DEFAULT 0 CHECK(highest_step_index BETWEEN 0 AND 20),
  story_page INTEGER NOT NULL DEFAULT 0 CHECK(story_page BETWEEN 0 AND 250),
  story_furthest INTEGER NOT NULL DEFAULT 0 CHECK(story_furthest BETWEEN 0 AND 250),
  lesson_index INTEGER NOT NULL DEFAULT 0 CHECK(lesson_index BETWEEN 0 AND 100),
  lesson_furthest INTEGER NOT NULL DEFAULT 0 CHECK(lesson_furthest BETWEEN 0 AND 100),
  revision INTEGER NOT NULL DEFAULT 0 CHECK(revision >= 0),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(account_id,level_id),
  CHECK(highest_step_index >= phase_index),
  CHECK(story_furthest >= story_page),
  CHECK(lesson_furthest >= lesson_index)
);

CREATE TABLE gameplay_events (
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL CHECK(length(event_id) = 36),
  event_type TEXT NOT NULL CHECK(event_type = 'checkpoint'),
  revision INTEGER NOT NULL CHECK(revision > 0),
  created_at INTEGER NOT NULL,
  PRIMARY KEY(account_id,event_id)
);

CREATE TABLE level_completions (
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  level_id INTEGER NOT NULL CHECK(level_id BETWEEN 1 AND 10),
  completed_at INTEGER NOT NULL,
  PRIMARY KEY(account_id,level_id)
);
