-- Isolated candidate only. No account is enrolled by this change.
begin;
create table if not exists private.passport_grant_v623(
 user_id uuid not null references auth.users(id) on delete cascade,
 dog_id bigint not null references public.dogs(id) on delete cascade,
 enabled boolean not null default false, manages_care boolean not null default false,
 primary key(user_id,dog_id));
-- Never choose a second recipient implicitly for an existing personal reminder.
create unique index if not exists passport_care_recipient_v623 on private.passport_grant_v623(dog_id)
 where enabled and manages_care;
alter table private.passport_grant_v623 enable row level security;
revoke all on private.passport_grant_v623 from public,anon,authenticated,service_role;

create or replace function private.passport_granted_v623(p_user uuid,p_dog bigint,manage boolean default false)
returns boolean language sql stable set search_path='' as $$
 select exists(select from private.passport_grant_v623 g
 join auth.users u on u.id=g.user_id
 join public.customer_profiles p on p.user_id=u.id and p.status='active'
 join public.dogs d on d.id=g.dog_id and d.active
 join public.customer_owner_links l on l.owner_id=d.owner_id and l.user_id=u.id
 where g.enabled and g.user_id=p_user and g.dog_id=p_dog
 and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<=now())
 and not exists(select from private.customer_access_controls_v336 c where c.user_id=p_user and c.blocked)
 and (l.allowed_dog_ids is null or d.id=any(l.allowed_dog_ids))
 and (not manage or (g.manages_care
   and not exists(select from private.passport_extras_pilot_binding_v1 b where b.enabled and b.dog_id=p_dog and b.user_id<>p_user)
   and not exists(select from private.passport_vet_details_config_v1 c where c.pilot_dog_id=p_dog and c.pilot_user_id<>p_user)
   and not exists(select from private.passport_prevention_config_v2 c where c.pilot_dog_id=p_dog and c.pilot_user_id<>p_user)
   and not exists(select from private.passport_prevention_details_v2 m where m.dog_id=p_dog and m.recipient_user_id<>p_user)
   and not exists(select from private.passport_vet_appointment_v1 a where a.dog_id=p_dog and a.recipient_user_id<>p_user and a.status='planned'))))
$$;
revoke all on function private.passport_granted_v623(uuid,bigint,boolean) from public,anon,authenticated,service_role;

create or replace function public.portal_passport_grants_v623(p_user uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',dog_id,'manage',private.passport_granted_v623(p_user,dog_id,true)) order by dog_id),'[]'::jsonb)
 from private.passport_grant_v623 where user_id=p_user and private.passport_granted_v623(p_user,dog_id)
$$;
create or replace function public.portal_passport_visit_routes_v623(p_user uuid,p_visits bigint[])
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('visit_id',a.visit_id,'dog_id',a.dog_id)),'[]'::jsonb)
 from private.gradebook_day_v1 a where a.recipient_user_id=p_user and a.published_at is not null
 and cardinality(p_visits)<=30 and a.visit_id=any(p_visits)
 and private.gradebook_scope_current_v1(p_user,a.dog_id,a.visit_date)
 and exists(select from public.portal_notifications n where n.recipient_user_id=p_user
   and n.notification_type='gradebook_entry' and n.entity_id=a.visit_id)
$$;
create or replace function public.portal_staff_passport_targets_v623(p_staff uuid,p_events bigint[])
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'dog_id',e.dog_id,'submitter',e.passport_submitted_by)),'[]'::jsonb)
 from public.portal_vaccination_review_events_v234 e
 where exists(select from public.staff s where s.user_id=p_staff and s.active)
 and cardinality(p_events)<=50 and e.id=any(p_events) and e.passport_upload_id is not null
 and private.passport_granted_v623(e.passport_submitted_by,e.dog_id)
$$;
revoke all on function public.portal_passport_grants_v623(uuid), public.portal_passport_visit_routes_v623(uuid,bigint[]),
 public.portal_staff_passport_targets_v623(uuid,bigint[]) from public,anon,authenticated;
grant execute on function public.portal_passport_grants_v623(uuid), public.portal_passport_visit_routes_v623(uuid,bigint[]),
 public.portal_staff_passport_targets_v623(uuid,bigint[]) to service_role;

-- Preserve the installed functions and their permissions. A repeated dry run
-- must find either all four originals or none. Never snapshot modified wrappers.
do $$
begin
 if to_regprocedure('private.extras_before_v623(uuid,bigint)') is null then
   alter function private.passport_extras_pilot_scope_v1(uuid,bigint) rename to extras_before_v623;
   alter function private.passport_prevention_scope_v2(uuid,bigint) rename to prevention_before_v623;
   alter function public.portal_passport_vet_details_capability_v1(uuid,bigint) rename to vet_before_v623;
   alter function public.vet_before_v623(uuid,bigint) set schema private;
   alter function public.portal_passport_prevention_save_v2(uuid,bigint,uuid,text,date,date,text,uuid,text,text) rename to save_before_v623;
   alter function public.save_before_v623(uuid,bigint,uuid,text,date,date,text,uuid,text,text) set schema private;
   revoke all on function private.vet_before_v623(uuid,bigint),private.save_before_v623(uuid,bigint,uuid,text,date,date,text,uuid,text,text) from public,anon,authenticated,service_role;
 end if;
 if to_regprocedure('private.prevention_before_v623(uuid,bigint)') is null or to_regprocedure('private.vet_before_v623(uuid,bigint)') is null or
 to_regprocedure('private.save_before_v623(uuid,bigint,uuid,text,date,date,text,uuid,text,text)') is null then raise exception 'Missing recovery definition';end if;
end $$;
create or replace function private.passport_extras_pilot_scope_v1(p_user_id uuid,p_dog_id bigint)
returns table(writes_enabled boolean) language sql stable set search_path='' as $$
 select * from private.extras_before_v623(p_user_id,p_dog_id)
 union all select private.passport_granted_v623(p_user_id,p_dog_id,true)
 where private.passport_granted_v623(p_user_id,p_dog_id)
 and not exists(select from private.passport_extras_pilot_binding_v1 b where b.user_id=p_user_id and b.dog_id=p_dog_id)
$$;
create or replace function private.passport_prevention_scope_v2(p_user uuid,p_dog bigint)
returns boolean language sql stable set search_path='' as $$
 select private.prevention_before_v623(p_user,p_dog) or
 (private.passport_granted_v623(p_user,p_dog,true) and not exists(
 select from private.passport_prevention_config_v2 c where c.pilot_user_id=p_user and c.pilot_dog_id=p_dog))
$$;
revoke all on function private.passport_extras_pilot_scope_v1(uuid,bigint), private.passport_prevention_scope_v2(uuid,bigint) from public,anon,authenticated,service_role;
create or replace function public.portal_passport_vet_details_capability_v1(p_user uuid,p_dog bigint)
returns boolean language sql stable security definer set search_path='' as $$
 select private.vet_before_v623(p_user,p_dog) or
 (private.passport_granted_v623(p_user,p_dog,true) and not exists(
 select from private.passport_vet_details_config_v1 c where c.pilot_user_id=p_user and c.pilot_dog_id=p_dog))
$$;
-- Keep the exact existing validation, replay, revision and photo logic. Replace
-- only the pair lock. Abort the installation if the expected source has drifted.
do $install$
declare original text; expected text:='perform 1 from private.passport_prevention_config_v2 where singleton and enabled and pilot_user_id=p_user and pilot_dog_id=p_dog for share;';
begin
 original:=pg_get_functiondef('private.save_before_v623(uuid,bigint,uuid,text,date,date,text,uuid,text,text)'::regprocedure);
 if position(expected in original)=0 or position('private.passport_extras_pilot_scope_v1(p_user,p_dog)' in original)=0 then
    raise exception 'Prevention baseline mismatch';
 end if;
 execute replace(replace(original,'FUNCTION private.save_before_v623(','FUNCTION public.portal_passport_prevention_save_v2('),expected,$patch$
  perform 1 from private.passport_prevention_config_v2 where singleton and enabled and pilot_user_id=p_user and pilot_dog_id=p_dog for share;
  if not found then
    perform 1 from private.passport_grant_v623 where user_id=p_user and dog_id=p_dog and enabled and manages_care
      and private.passport_prevention_scope_v2(p_user,p_dog) for update;
  end if;$patch$);
end $install$;
revoke all on function public.portal_passport_vet_details_capability_v1(uuid,bigint), public.portal_passport_prevention_save_v2(uuid,bigint,uuid,text,date,date,text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.portal_passport_vet_details_capability_v1(uuid,bigint), public.portal_passport_prevention_save_v2(uuid,bigint,uuid,text,date,date,text,uuid,text,text) to service_role;
-- Logical migration: no copies, renames, state edits or new validity claims.
-- Each physical ID appears once. Only explicit type metadata can name a type.
create or replace view private.passport_proof_inventory_v623 as
 select p.dog_id,p.id as proof_id,p.is_current,p.passport_vaccination_type as explicit_type,
   refs.date_types,refs.accepted_types,
   case when p.passport_vaccination_type is not null then 'typed'
        when refs.date_types>0 then 'date_linked'
        when refs.accepted_types>0 then 'shared_evidence'
        else 'unassigned' end as category
 from public.vaccination_proofs p cross join lateral (
  select count(*) filter(where s.date_proof_id=p.id) as date_types,
   count(*) filter(where s.accepted_proof_id=p.id) as accepted_types
  from private.vaccination_state_v234 s where s.dog_id=p.dog_id
 ) refs where p.is_current or p.passport_vaccination_type is not null;
revoke all on private.passport_proof_inventory_v623 from public,anon,authenticated,service_role;
commit;
