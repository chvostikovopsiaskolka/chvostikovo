-- First disable pilot bindings and drain in-flight requests. Existing decisions
-- and documents remain readable through the customer backend.
begin;
drop function public.portal_staff_passport_review_ids(uuid,uuid,bigint,bigint[]);
drop function public.portal_staff_passport_review(uuid,uuid,bigint,bigint,text);
commit;
