ALTER TABLE gameplay_state ADD COLUMN hearts INTEGER NOT NULL DEFAULT 5 CHECK(hearts BETWEEN 0 AND 5);
ALTER TABLE gameplay_state ADD COLUMN heart_restore_at INTEGER;
ALTER TABLE gameplay_state ADD COLUMN heart_revision INTEGER NOT NULL DEFAULT 0 CHECK(heart_revision >= 0);

CREATE TABLE quiz_attempts (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  level_id INTEGER NOT NULL CHECK(level_id BETWEEN 1 AND 10),
  start_event_id TEXT NOT NULL CHECK(length(start_event_id)=36),
  questions_json TEXT NOT NULL,
  current_index INTEGER NOT NULL DEFAULT 0 CHECK(current_index BETWEEN 0 AND 4),
  matched_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','passed','failed','restarted')),
  revision INTEGER NOT NULL DEFAULT 0 CHECK(revision >= 0),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(account_id,start_event_id)
);
CREATE UNIQUE INDEX quiz_one_active_per_account ON quiz_attempts(account_id) WHERE status='active';
CREATE INDEX quiz_attempt_owner ON quiz_attempts(account_id,level_id,created_at);

CREATE TABLE quiz_submissions (
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL CHECK(length(event_id)=36),
  submission_id TEXT NOT NULL UNIQUE,
  attempt_id TEXT NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  question_index INTEGER NOT NULL CHECK(question_index BETWEEN 0 AND 4),
  attempt_revision INTEGER NOT NULL CHECK(attempt_revision >= 0),
  heart_revision INTEGER NOT NULL CHECK(heart_revision >= 0),
  answer_json TEXT NOT NULL,
  result_json TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY(account_id,event_id)
);
