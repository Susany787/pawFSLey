ALTER TABLE accounts ADD COLUMN sticker_verifier TEXT;
ALTER TABLE accounts ADD COLUMN recovery_verifier TEXT;
ALTER TABLE accounts ADD COLUMN auth_revision INTEGER NOT NULL DEFAULT 1;

CREATE TABLE trusted_devices (
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL,
  public_jwk TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  revoked_at INTEGER,
  PRIMARY KEY (account_id, device_id)
);
CREATE INDEX trusted_devices_owner ON trusted_devices(account_id, revoked_at);

CREATE TABLE auth_challenges (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT REFERENCES accounts(id) ON DELETE CASCADE,
  username_key TEXT NOT NULL,
  device_id TEXT,
  nonce_hash TEXT NOT NULL,
  source_key TEXT NOT NULL,
  action TEXT NOT NULL CHECK(action IN ('recovery','reauth')),
  expires INTEGER NOT NULL,
  consumed_at INTEGER,
  consumed_by TEXT
);
CREATE INDEX auth_challenges_expiry ON auth_challenges(expires);
CREATE INDEX auth_challenges_owner ON auth_challenges(account_id, action, expires);

CREATE TABLE recovery_grants (
  token_digest TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  recovery_verifier TEXT,
  expires INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  consumed_by TEXT
);
CREATE INDEX recovery_grants_expiry ON recovery_grants(expires);
CREATE INDEX recovery_grants_owner ON recovery_grants(account_id, expires);
