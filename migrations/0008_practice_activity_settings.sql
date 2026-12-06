CREATE TABLE account_settings (
 account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
 lang TEXT NOT NULL CHECK(lang IN ('en','tl')),
 sound INTEGER NOT NULL CHECK(sound IN (0,1)),
 revision INTEGER NOT NULL
);
CREATE TABLE practice_sessions (
 account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 id TEXT NOT NULL, mode TEXT NOT NULL, questions TEXT NOT NULL,
 completed_day TEXT, PRIMARY KEY(account_id,id)
);
CREATE TABLE daily_activity (
 account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 day TEXT NOT NULL, kind TEXT NOT NULL, PRIMARY KEY(account_id,day,kind)
);
INSERT OR IGNORE INTO daily_activity SELECT account_id,date(completed_at/1000,'unixepoch','+8 hours'),'level' FROM level_completions;
