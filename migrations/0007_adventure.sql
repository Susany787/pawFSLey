ALTER TABLE quiz_attempts ADD COLUMN archived INTEGER NOT NULL DEFAULT 0;
ALTER TABLE quiz_attempts ADD COLUMN clue_hint INTEGER NOT NULL DEFAULT 0;
ALTER TABLE quiz_attempts ADD COLUMN clue_solved INTEGER NOT NULL DEFAULT 0;
ALTER TABLE gameplay_state ADD COLUMN last_event TEXT;
CREATE TABLE learned_signs (
 account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 sign_id TEXT NOT NULL,
 PRIMARY KEY(account_id,sign_id)
);
CREATE TABLE adventure_events (
 account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 event_id TEXT NOT NULL,
 operation TEXT NOT NULL,
 marker TEXT NOT NULL UNIQUE,
 PRIMARY KEY(account_id,event_id)
);
