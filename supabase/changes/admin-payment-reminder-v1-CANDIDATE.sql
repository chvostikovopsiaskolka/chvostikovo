-- REVIEW ONLY: no production changes; separate approval required for schema and scheduler.
-- Existing private.dispatch_admin_push transport. The cron will be enabled separately only after Edge and Admin route are verified.
BEGIN;
CREATE TABLE private.admin_payment_reminder_notice_v1 (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 recipient_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 reminder_day date NOT NULL,
 stage smallint NOT NULL CHECK (stage IN (18,19)),
 UNIQUE(recipient_user_id,reminder_day,stage)
);
ALTER TABLE private.admin_payment_reminder_notice_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.admin_payment_reminder_notice_v1 FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER admin_payment_reminder_dispatch_v1 AFTER INSERT ON private.admin_payment_reminder_notice_v1 FOR EACH ROW EXECUTE FUNCTION private.dispatch_admin_push();
CREATE FUNCTION private.admin_payment_reminder_stage_v1(p_now timestamptz) RETURNS smallint
LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT CASE WHEN p_now IS NULL THEN NULL WHEN (p_now AT TIME ZONE 'Europe/Bratislava')::time >= time '18:00' AND (p_now AT TIME ZONE 'Europe/Bratislava')::time < time '18:15' THEN 18::smallint WHEN (p_now AT TIME ZONE 'Europe/Bratislava')::time >= time '19:00' AND (p_now AT TIME ZONE 'Europe/Bratislava')::time < time '19:15' THEN 19::smallint ELSE NULL END
$$;
REVOKE ALL ON FUNCTION private.admin_payment_reminder_stage_v1(timestamptz) FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION private.admin_payment_reminder_due_v1(p_now timestamptz) RETURNS boolean
LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT p_now IS NOT NULL AND private.admin_payment_reminder_stage_v1(p_now) IS NOT NULL
 AND (p_now AT TIME ZONE 'Europe/Bratislava')::date >= date '2027-01-01'
 AND extract(isodow FROM (p_now AT TIME ZONE 'Europe/Bratislava')::date) BETWEEN 1 AND 5
 AND NOT EXISTS(SELECT 1 FROM public.portal_day_settings WHERE day=(p_now AT TIME ZONE 'Europe/Bratislava')::date AND bookings_open IS FALSE)
 AND EXISTS(SELECT 1 FROM public.visits v LEFT JOIN private.admin_single_payment_method_v1 m ON m.visit_id=v.id
  WHERE v.visit_date=(p_now AT TIME ZONE 'Europe/Bratislava')::date AND v.visit_date >= (SELECT max(l.start_on) FROM private.admin_payment_method_launch_v1 l)
  AND v.entry_type='single' AND v.pass_id IS NULL AND v.value_amount>0 AND m.visit_id IS NULL)
$$;
REVOKE ALL ON FUNCTION private.admin_payment_reminder_due_v1(timestamptz) FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION private.admin_payment_reminder_enqueue_v1(p_now timestamptz) RETURNS integer
LANGUAGE plpgsql SET search_path='' AS $$
DECLARE n integer;
BEGIN
 IF NOT coalesce(private.admin_payment_reminder_due_v1(p_now),false) THEN RETURN 0; END IF;
 INSERT INTO private.admin_payment_reminder_notice_v1(recipient_user_id,reminder_day,stage)
 SELECT s.user_id,(p_now AT TIME ZONE 'Europe/Bratislava')::date,private.admin_payment_reminder_stage_v1(p_now) FROM public.staff s WHERE s.active IS TRUE
 ON CONFLICT(recipient_user_id,reminder_day,stage) DO NOTHING;
 GET DIAGNOSTICS n=ROW_COUNT; RETURN n;
END $$;
REVOKE ALL ON FUNCTION private.admin_payment_reminder_enqueue_v1(timestamptz) FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.admin_payment_reminder_push_current_v1(p_user uuid,p_notice bigint) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM private.admin_payment_reminder_notice_v1 n JOIN public.staff s ON s.user_id=n.recipient_user_id AND s.active IS TRUE
 WHERE n.id=p_notice AND n.recipient_user_id=p_user AND n.reminder_day=(statement_timestamp() AT TIME ZONE 'Europe/Bratislava')::date
 AND n.stage=private.admin_payment_reminder_stage_v1(statement_timestamp()) AND private.admin_payment_reminder_due_v1(statement_timestamp()))
$$;
REVOKE ALL ON FUNCTION public.admin_payment_reminder_push_current_v1(uuid,bigint) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.admin_payment_reminder_push_current_v1(uuid,bigint) TO service_role;
COMMIT;
-- Proposed separate scheduler activation only when verified:
-- cron schedule * 16-18 * * 1-5 UTC, with local window/date gates above; one named task only.