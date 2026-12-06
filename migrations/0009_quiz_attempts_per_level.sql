CREATE UNIQUE INDEX quiz_one_active_per_level ON quiz_attempts(account_id,level_id) WHERE status='active';
DROP INDEX quiz_one_active_per_account;
