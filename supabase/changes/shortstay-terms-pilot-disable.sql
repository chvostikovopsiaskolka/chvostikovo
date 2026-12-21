-- Disable without destroying any test receipt. Does not alter real terms or accounts.
BEGIN;
REVOKE EXECUTE ON FUNCTION public.shortstay_terms_pilot_issue(uuid,text) FROM service_role;
REVOKE EXECUTE ON FUNCTION public.shortstay_terms_pilot_open(text) FROM service_role;
REVOKE EXECUTE ON FUNCTION public.shortstay_terms_pilot_accept(text,text,boolean) FROM service_role;
REVOKE EXECUTE ON FUNCTION public.shortstay_terms_pilot_status(uuid) FROM service_role;
COMMIT;
