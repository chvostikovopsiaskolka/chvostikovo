-- DRAFT ONLY; run only after separate approved activation needs rollback.
-- No customer-data deletion, no scope widening, no removal of retention.
UPDATE private.vet_hours_suggestions_config_v1 SET enabled=false WHERE singleton AND enabled;
DO $$ BEGIN
 IF (SELECT count(*) FROM private.vet_hours_suggestions_config_v1 WHERE singleton AND NOT enabled) <> 1 THEN RAISE EXCEPTION 'Vet-hours kill switch did not confirm hard-off'; END IF;
END $$;
-- Independently set existing Edge flag PASSPORT_VET_HOURS_SUGGESTION_PILOT_ENABLED=false in authorized deployment mechanism.
-- Keep the scoped owner/capability/submit definitions and daily retention; own read/withdraw remains available for binding pair.
