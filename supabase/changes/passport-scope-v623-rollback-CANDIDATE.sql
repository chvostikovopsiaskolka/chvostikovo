-- After disabling rollout and draining existing requests. Keep the grant rows
-- locked down for audit. No proof, state, reminder, or storage object is touched.
begin;
do $$
begin
 if to_regclass('private.passport_grant_v623') is not null then
   -- Keep enrollment records for review, never resurrect privileges on reinstall.
   update private.passport_grant_v623 set enabled=false,manages_care=false
    where enabled or manages_care;
 end if;
 if to_regprocedure('private.extras_before_v623(uuid,bigint)') is not null then
   drop function public.portal_passport_prevention_save_v2(uuid,bigint,uuid,text,date,date,text,uuid,text,text);
   drop function public.portal_passport_vet_details_capability_v1(uuid,bigint);
   drop function private.passport_prevention_scope_v2(uuid,bigint);
   drop function private.passport_extras_pilot_scope_v1(uuid,bigint);
   alter function private.extras_before_v623(uuid,bigint) rename to passport_extras_pilot_scope_v1;
   alter function private.prevention_before_v623(uuid,bigint) rename to passport_prevention_scope_v2;
   alter function private.vet_before_v623(uuid,bigint) set schema public;
   alter function public.vet_before_v623(uuid,bigint) rename to portal_passport_vet_details_capability_v1;
   alter function private.save_before_v623(uuid,bigint,uuid,text,date,date,text,uuid,text,text) set schema public;
   alter function public.save_before_v623(uuid,bigint,uuid,text,date,date,text,uuid,text,text) rename to portal_passport_prevention_save_v2;
   grant execute on function public.portal_passport_vet_details_capability_v1(uuid,bigint),
      public.portal_passport_prevention_save_v2(uuid,bigint,uuid,text,date,date,text,uuid,text,text) to service_role;
 end if;
end $$;
drop view if exists private.passport_proof_inventory_v623;
drop function if exists public.portal_staff_passport_targets_v623(uuid,bigint[]);
drop function if exists public.portal_passport_visit_routes_v623(uuid,bigint[]);
drop function if exists public.portal_passport_grants_v623(uuid);
drop function if exists private.passport_granted_v623(uuid,bigint,boolean);
commit;
