-- First remove both Edge pilot bindings and roll back the customer candidate.
-- Keep actual drafts and verified links intact. This cleanup is for an unused
-- schema or disposable fixtures after handling their staged objects separately.
begin;
lock table public.portal_vaccination_review_events_v234, public.vaccination_proofs in access exclusive mode;
do $$
begin
  if exists (select 1 from public.portal_vaccination_review_events_v234 where passport_upload_id is not null)
     or exists (select 1 from public.vaccination_proofs where passport_vaccination_type is not null) then
    raise exception 'Pilot data exists. Keep the additive schema and use the feature rollback.';
  end if;
end;
$$;
drop function public.portal_submit_passport_vaccine(uuid,bigint,text,uuid,date,date);
drop function public.portal_passport_vaccine_detail(uuid,bigint,text);
drop function private.passport_vaccine_baseline(bigint,text);
drop index public.passport_pending_review_per_type;
drop index public.passport_verified_proof_per_type;
alter table public.vaccination_proofs drop constraint passport_approved_proof_scope,drop column passport_review_event_id;
alter table public.portal_vaccination_review_events_v234
  drop constraint passport_review_fields,
  drop column passport_upload_id,
  drop column passport_submitted_by,
  drop column passport_proposed_until,
  drop column passport_baseline_token,
  drop column passport_decision;
alter table public.vaccination_proofs drop column passport_vaccination_type;
commit;
