-- Operational rollback; disable edge feature/write/reminder flags and unschedule FIRST.
-- Preserve appointment data for recovery; no destructive DDL in rollback.
select cron.unschedule('chvostikovo-vet-appointment-pilot-v1');
