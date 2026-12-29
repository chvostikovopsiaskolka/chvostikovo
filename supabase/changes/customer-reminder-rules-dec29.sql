begin;
do $guard$
begin
  if not exists (select 1 from pg_proc where oid='private.enqueue_care_expiry_milestones(date,bigint)'::regprocedure
    and md5(prosrc)='1be342e1500fb74d13271cda6a9b221e' and prosecdef and proconfig=array['search_path=""']
    and pg_get_userbyid(proowner)='postgres' and proacl::text='{postgres=X/postgres}')
    or has_function_privilege('anon','private.enqueue_care_expiry_milestones(date,bigint)','execute')
    or has_function_privilege('authenticated','private.enqueue_care_expiry_milestones(date,bigint)','execute')
    then raise exception 'Unexpected reminder function state: enqueue_care_expiry_milestones'; end if;
  if not exists (select 1 from pg_proc where oid='private.enqueue_vet_appointment_v1(timestamp with time zone)'::regprocedure
    and md5(prosrc)='fbdfdd510b63632cc733742c79ac5448' and prosecdef and proconfig=array['search_path=""']
    and pg_get_userbyid(proowner)='postgres' and proacl::text='{postgres=X/postgres}')
    or has_function_privilege('anon','private.enqueue_vet_appointment_v1(timestamp with time zone)','execute')
    or has_function_privilege('authenticated','private.enqueue_vet_appointment_v1(timestamp with time zone)','execute')
    then raise exception 'Unexpected reminder function state: enqueue_vet_appointment_v1'; end if;
  if not exists (select 1 from pg_proc where oid='public.portal_vet_appointment_push_current_v1(uuid,bigint,text)'::regprocedure
    and md5(prosrc)='576b529fc0b33c4bd9d671f6910a9a86' and prosecdef and proconfig=array['search_path=""']
    and pg_get_userbyid(proowner)='postgres' and proacl::text='{postgres=X/postgres,service_role=X/postgres}')
    or has_function_privilege('anon','public.portal_vet_appointment_push_current_v1(uuid,bigint,text)','execute')
    or has_function_privilege('authenticated','public.portal_vet_appointment_push_current_v1(uuid,bigint,text)','execute')
    then raise exception 'Unexpected reminder function state: portal_vet_appointment_push_current_v1'; end if;
  if not exists (select 1 from pg_proc where oid='public.portal_passport_vet_notice_details_v1(uuid,bigint,bigint)'::regprocedure
    and md5(prosrc)='d776eb2bb8959b9c76b0504529eb8462' and prosecdef and proconfig=array['search_path=""']
    and pg_get_userbyid(proowner)='postgres' and proacl::text='{postgres=X/postgres,service_role=X/postgres}')
    or has_function_privilege('anon','public.portal_passport_vet_notice_details_v1(uuid,bigint,bigint)','execute')
    or has_function_privilege('authenticated','public.portal_passport_vet_notice_details_v1(uuid,bigint,bigint)','execute')
    then raise exception 'Unexpected reminder function state: portal_passport_vet_notice_details_v1'; end if;
end $guard$;

CREATE OR REPLACE FUNCTION private.enqueue_care_expiry_milestones(p_today date, p_dog_id bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_vaccinations integer := 0;
  v_passes integer := 0;
  v_pushes integer := 0;
begin
  if p_today is null then raise exception 'Dátum spracovania nesmie byť prázdny.'; end if;

  -- Remove outdated notices when the vaccination was renewed or removed.
  with latest as (
    select distinct on (v.dog_id,v.vaccination_type)
      v.id,v.dog_id,v.vaccination_type,v.valid_until
    from public.vaccinations v
    where p_dog_id is null or v.dog_id=p_dog_id
    order by v.dog_id,v.vaccination_type,v.created_at desc,v.id desc
  )
  update public.portal_notifications n
  set visible_until=least(coalesce(n.visible_until,p_today-1),p_today-1)
  where n.notification_type='vaccination_expiry'
    and (p_dog_id is null or exists(select 1 from public.vaccinations x where x.id=n.entity_id and x.dog_id=p_dog_id))
    and coalesce(n.visible_until,p_today)>=p_today
    and not exists (
      select 1 from latest v where n.entity_type='vaccination'
        and n.entity_id=v.id
        and n.event_key='vaccination:'||v.dog_id||':'||v.vaccination_type||':'||v.valid_until
    );

  with latest as (
    select distinct on (v.dog_id,v.vaccination_type)
      v.id,v.dog_id,v.vaccination_type,v.valid_until
    from public.vaccinations v
    where p_dog_id is null or v.dog_id=p_dog_id
    order by v.dog_id,v.vaccination_type,v.created_at desc,v.id desc
  )
  insert into public.portal_notifications(
    recipient_user_id,notification_type,title,body,entity_type,entity_id,
    event_key,visible_from,visible_until,push_title,push_body
  )
  select distinct l.user_id,'vaccination_expiry','Očkovanie čoskoro končí',
    case when v.valid_until-p_today=0 then
      'Dnes končí platnosť očkovania '||d.name||': '||case when v.vaccination_type='infectious' and exists (select 1 from public.vaccinations vl where vl.dog_id=v.dog_id and vl.vaccination_type='lepto_l4') then 'Infekčné ochorenia DHPPi' else private.vaccination_label(v.vaccination_type) end||'.'
    else private.dog_name_dative(d.name,d.sex)
      ||' o '||(v.valid_until-p_today)||' dní končí platnosť očkovania proti '
      ||case v.vaccination_type when 'rabies' then 'besnote'
        when 'infectious' then case when exists (select 1 from public.vaccinations vl where vl.dog_id=v.dog_id and vl.vaccination_type='lepto_l4') then 'infekčným ochoreniam DHPPi' else 'infekčným ochoreniam DHPPi+L' end
        when 'lepto_l4' then 'leptospiróze (L4)' when 'leptospiróza L4' then 'leptospiróze (L4)' else 'kotercovému kašľu' end||'.' end,
    'vaccination',v.id,
    'vaccination:'||v.dog_id||':'||v.vaccination_type||':'||v.valid_until,
    p_today,v.valid_until,null,null
  from latest v join public.dogs d on d.id=v.dog_id and d.active=true
  join public.customer_owner_links l on l.owner_id=d.owner_id AND (l.allowed_dog_ids IS NULL OR d.id=ANY(l.allowed_dog_ids))
  where v.vaccination_type in ('rabies','infectious','kennel_cough','lepto_l4')
    and v.valid_until-p_today between 0 and 7
  on conflict (recipient_user_id,event_key) where event_key is not null do nothing;
  get diagnostics v_vaccinations=row_count;

  -- Repair already existing generic in-app text without inserting another event.
  update public.portal_notifications n
  set title='Očkovanie čoskoro končí',
      body=private.dog_name_dative(d.name,d.sex)
        ||' o '||(v.valid_until-p_today)||' dní končí platnosť očkovania proti '
        ||case v.vaccination_type when 'rabies' then 'besnote'
          when 'infectious' then case when exists (select 1 from public.vaccinations vl where vl.dog_id=v.dog_id and vl.vaccination_type='lepto_l4') then 'infekčným ochoreniam DHPPi' else 'infekčným ochoreniam DHPPi+L' end
          when 'lepto_l4' then 'leptospiróze (L4)' when 'leptospiróza L4' then 'leptospiróze (L4)' else 'kotercovému kašľu' end||'.'
  from public.vaccinations v join public.dogs d on d.id=v.dog_id
  where n.notification_type='vaccination_expiry' and n.entity_id=v.id
    and (p_dog_id is null or v.dog_id=p_dog_id)
    and v.valid_until>=p_today and n.visible_until>=p_today
    and n.title is distinct from 'Očkovanie čoskoro končí';

  -- Aggregate all vaccination types for one dog and one milestone before a single push.
  with latest as (
    select distinct on (v.dog_id,v.vaccination_type)
      v.id,v.dog_id,v.vaccination_type,v.valid_until
    from public.vaccinations v
    where p_dog_id is null or v.dog_id=p_dog_id
    order by v.dog_id,v.vaccination_type,v.created_at desc,v.id desc
  ), grouped as (
    select d.id dog_id,d.name,d.sex,l.user_id,v.valid_until,
      v.valid_until-p_today days,
      array_agg(case v.vaccination_type when 'rabies' then 'besnota'
        when 'infectious' then case when exists (select 1 from public.vaccinations vl where vl.dog_id=v.dog_id and vl.vaccination_type='lepto_l4') then 'infekčné ochorenia DHPPi' else 'infekčné ochorenia DHPPi+L' end
        when 'lepto_l4' then 'leptospiróza L4' else 'kotercový kašeľ' end
        order by case v.vaccination_type when 'rabies' then 1 when 'infectious' then 2 when 'kennel_cough' then 3 else 4 end) labels
    from latest v join public.dogs d on d.id=v.dog_id and d.active=true
    join public.customer_owner_links l on l.owner_id=d.owner_id AND (l.allowed_dog_ids IS NULL OR d.id=ANY(l.allowed_dog_ids))
    where v.vaccination_type in ('rabies','infectious','kennel_cough','lepto_l4')
      and v.valid_until-p_today in (30, 7)
    group by d.id,d.name,d.sex,l.user_id,v.valid_until,v.valid_until-p_today
  )
  insert into public.portal_notifications(
    recipient_user_id,notification_type,title,body,entity_type,entity_id,
    event_key,read_at,push_title,push_body
  )
  select user_id,'vaccination_milestone_push',
    case when days=30 then 'Očkovanie končí o 30 dní 🐾' else 'Očkovanie končí o 7 dní 🐾' end,
    private.dog_name_dative(name,sex)
      ||case when days=30 then ' o 30 dní končí platnosť očkovania' else ' zostáva 7 dní do konca platnosti očkovania' end
      ||case when cardinality(labels)=1 then ' proti '||case labels[1]
        when 'besnota' then 'besnote'
        when 'infekčné ochorenia DHPPi' then 'infekčným ochoreniam DHPPi' when 'infekčné ochorenia DHPPi+L' then 'infekčným ochoreniam DHPPi+L'
        when 'lepto_l4' then 'leptospiróze (L4)' when 'leptospiróza L4' then 'leptospiróze (L4)' else 'kotercovému kašľu' end
        else ': '||array_to_string(labels[1:cardinality(labels)-1],', ')||' a '||labels[cardinality(labels)] end
      ||case when days=7 then '. Po preočkovaní nezabudnite doplniť novú platnosť v aplikácii.'
        else '. Nezabudnite naplánovať preočkovanie.' end,
    'dog',dog_id,
    'vaccination_push:'||dog_id||':'||valid_until||':'||days,
    now(),
    case when days=30 then 'Očkovanie končí o 30 dní 🐾' else 'Očkovanie končí o 7 dní 🐾' end,
    private.dog_name_dative(name,sex)
      ||case when days=30 then ' o 30 dní končí platnosť očkovania' else ' zostáva 7 dní do konca platnosti očkovania' end
      ||case when cardinality(labels)=1 then ' proti '||case labels[1]
        when 'besnota' then 'besnote'
        when 'infekčné ochorenia DHPPi' then 'infekčným ochoreniam DHPPi' when 'infekčné ochorenia DHPPi+L' then 'infekčným ochoreniam DHPPi+L'
        when 'lepto_l4' then 'leptospiróze (L4)' when 'leptospiróza L4' then 'leptospiróze (L4)' else 'kotercovému kašľu' end
        else ': '||array_to_string(labels[1:cardinality(labels)-1],', ')||' a '||labels[cardinality(labels)] end
      ||case when days=7 then '. Po preočkovaní nezabudnite doplniť novú platnosť v aplikácii.'
        else '. Nezabudnite naplánovať preočkovanie.' end
  from grouped
  on conflict (recipient_user_id,event_key) where event_key is not null do nothing;
  get diagnostics v_pushes=row_count;

  with eligible as (
    select p.id,p.dog_id,p.valid_until,p.total_entries-p.used_entries remaining,
      d.name,d.sex,l.user_id
    from public.passes p join public.dogs d on d.id=p.dog_id and d.active=true
    join public.customer_owner_links l on l.owner_id=d.owner_id AND (l.allowed_dog_ids IS NULL OR d.id=ANY(l.allowed_dog_ids))
    where (p_dog_id is null or p.dog_id=p_dog_id)
      and p.status='active' and p.no_expiry=false and p.valid_until=p_today+14
      and p.used_entries<p.total_entries
      and p.total_entries-p.used_entries > 5
      and p.total_entries-p.used_entries > (
        select count(*) from public.reservations r
        where r.pass_id=p.id and r.status='booked'
          and r.reservation_date between p_today and p.valid_until
      )
  )
  insert into public.portal_notifications(
    recipient_user_id,notification_type,title,body,entity_type,entity_id,
    event_key,visible_from,visible_until,push_title,push_body
  )
  select user_id,'pass_expiry','Permanentka čoskoro končí',
    private.dog_name_dative(name,sex)
      ||' končí permanentka o 14 dní. Zostáva vám ešte '||remaining||' '
      ||case when remaining=1 then 'vstup' when remaining between 2 and 4 then 'vstupy' else 'vstupov' end
      ||'. Prihláste '||private.dog_name_accusative(name,sex)
      ||' do škôlky ešte pred skončením platnosti permanentky.',
    'pass',id,'pass_expiry:'||id||':'||valid_until||':14',p_today,valid_until,
    'Permanentka čoskoro končí 🐾',
    private.dog_name_dative(name,sex)
      ||' končí permanentka o 14 dní. Zostáva vám ešte '||remaining||' '
      ||case when remaining=1 then 'vstup' when remaining between 2 and 4 then 'vstupy' else 'vstupov' end
      ||'. Prihláste '||private.dog_name_accusative(name,sex)
      ||' do škôlky, aby vám vstup neprepadol.'
  from eligible
  on conflict (recipient_user_id,event_key) where event_key is not null do nothing;
  get diagnostics v_passes=row_count;
  return jsonb_build_object('vaccination_created',v_vaccinations,
    'vaccination_push_created',v_pushes,'pass_created',v_passes);
end
$function$;

CREATE OR REPLACE FUNCTION private.enqueue_vet_appointment_v1(p_now timestamp with time zone DEFAULT clock_timestamp())
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare local_now timestamp:=p_now at time zone 'Europe/Bratislava'; inserted integer;
begin
  if p_now is null then return 0;end if;
  with eligible as (
    select a.* from private.passport_vet_appointment_v1 a
    where a.status='planned' and private.passport_vet_appointment_owner_v1(a.recipient_user_id,a.dog_id)
      and ((a.scheduled_on=local_now::date+1 and local_now::time>=time '08:00') or
           (a.purpose='vaccination' and ((((a.scheduled_on+a.scheduled_time) at time zone 'Europe/Bratislava')+interval '60 minutes') at time zone 'Europe/Bratislava')::date=local_now::date and p_now>=(((a.scheduled_on+a.scheduled_time) at time zone 'Europe/Bratislava')+interval '60 minutes') and not exists (
             select 1 from private.passport_vet_appointment_details_v1 d
             join public.portal_vaccination_review_events_v234 e
               on e.dog_id=d.dog_id and e.vaccination_type=d.vaccination_type
               and e.passport_submitted_by=d.recipient_user_id
             where d.dog_id=a.dog_id and d.recipient_user_id=a.recipient_user_id
               and d.appointment_id=a.appointment_id and d.appointment_revision=a.revision
               and e.passport_upload_id is not null
               and e.created_at>=((a.scheduled_on+a.scheduled_time) at time zone 'Europe/Bratislava')
               and ((e.review_status='pending' and e.passport_decision is null)
                    or (e.review_status='reviewed' and e.passport_decision='approved'))
           )))
    for update of a
  ), notices as (
    select a.*,case when a.scheduled_on=local_now::date+1 then 'before' else 'vaccination' end as stage from eligible a
  ) insert into public.portal_notifications(recipient_user_id,notification_type,title,body,entity_type,entity_id,event_key,visible_from,visible_until,push_title,push_body)
  select recipient_user_id,case stage when 'before' then 'vet_appointment_before' else 'vet_appointment_vaccination' end,
    case stage when 'before' then 'Zajtra máte termín u veterinára' else 'Aktualizujte očkovania po návšteve' end,
    case stage when 'before' then 'Dohodnutý termín je zajtra o '||left(scheduled_time::text,5)||'.' else 'Ak ste boli na očkovaní, doplňte novú platnosť a fotografiu v preukaze psíka.' end,
    'dog',dog_id,'vet-appointment:'||appointment_id||':'||revision||':'||stage,local_now::date,local_now::date,
    'Chvostíkovo','Máte pripomienku k preukazu psíka.'
    from notices n where not exists(select from public.portal_notifications old where old.recipient_user_id=n.recipient_user_id and
      old.event_key like 'vet-appointment:'||n.appointment_id::text||':%:'||n.stage and old.visible_from=local_now::date)
  on conflict(recipient_user_id,event_key) where event_key is not null do nothing;
  get diagnostics inserted=row_count;return inserted;
end $function$;

CREATE OR REPLACE FUNCTION public.portal_vet_appointment_push_current_v1(p_user_id uuid, p_dog_id bigint, p_event_key text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
select exists(select from private.passport_vet_appointment_v1 a where a.dog_id=p_dog_id and a.recipient_user_id=p_user_id and a.status='planned'
  and private.passport_vet_appointment_owner_v1(p_user_id,p_dog_id) and (
   p_event_key='vet-appointment:'||a.appointment_id::text||':'||a.revision::text||':before' and a.scheduled_on=(clock_timestamp() at time zone 'Europe/Bratislava')::date+1 or
   p_event_key='vet-appointment:'||a.appointment_id::text||':'||a.revision::text||':vaccination' and a.purpose='vaccination' and ((((a.scheduled_on+a.scheduled_time) at time zone 'Europe/Bratislava')+interval '60 minutes') at time zone 'Europe/Bratislava')::date=(clock_timestamp() at time zone 'Europe/Bratislava')::date and clock_timestamp()>=(((a.scheduled_on+a.scheduled_time) at time zone 'Europe/Bratislava')+interval '60 minutes') and not exists (
             select 1 from private.passport_vet_appointment_details_v1 d
             join public.portal_vaccination_review_events_v234 e
               on e.dog_id=d.dog_id and e.vaccination_type=d.vaccination_type
               and e.passport_submitted_by=d.recipient_user_id
             where d.dog_id=a.dog_id and d.recipient_user_id=a.recipient_user_id
               and d.appointment_id=a.appointment_id and d.appointment_revision=a.revision
               and e.passport_upload_id is not null
               and e.created_at>=((a.scheduled_on+a.scheduled_time) at time zone 'Europe/Bratislava')
               and ((e.review_status='pending' and e.passport_decision is null)
                    or (e.review_status='reviewed' and e.passport_decision='approved'))
           )))
$function$;

CREATE OR REPLACE FUNCTION public.portal_passport_vet_notice_details_v1(p_user uuid, p_dog bigint, p_notice bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n public.portal_notifications%rowtype; a private.passport_vet_appointment_v1%rowtype; k text; local_now timestamp:=clock_timestamp() at time zone 'Europe/Bratislava';
begin
 if not public.portal_passport_vet_details_capability_v1(p_user,p_dog) then return null;end if;
 select * into n from public.portal_notifications where id=p_notice and recipient_user_id=p_user and entity_type='dog' and entity_id=p_dog and visible_from<=local_now::date and visible_until>=local_now::date;
 if not found or n.notification_type not in ('vet_appointment_before','vet_appointment_vaccination') then return null;end if;
 if not public.portal_vet_appointment_push_current_v1(p_user,p_dog,n.event_key) then return null;end if;
 select * into a from private.passport_vet_appointment_v1 where dog_id=p_dog and recipient_user_id=p_user and status='planned';
 if not found then return null;end if;
 if n.notification_type='vet_appointment_before' and n.event_key='vet-appointment:'||a.appointment_id::text||':'||a.revision::text||':before' and a.scheduled_on=local_now::date+1 and local_now::time>=time '08:00' then
  return jsonb_build_object('route','appointment','vaccination_type',null);
 elsif n.notification_type='vet_appointment_vaccination' and n.event_key='vet-appointment:'||a.appointment_id::text||':'||a.revision::text||':vaccination' and a.purpose='vaccination' and ((((a.scheduled_on+a.scheduled_time) at time zone 'Europe/Bratislava')+interval '60 minutes') at time zone 'Europe/Bratislava')::date=local_now::date and clock_timestamp()>=(((a.scheduled_on+a.scheduled_time) at time zone 'Europe/Bratislava')+interval '60 minutes') then
  select d.vaccination_type into k from private.passport_vet_appointment_details_v1 d where d.dog_id=p_dog and d.recipient_user_id=p_user and d.appointment_id=a.appointment_id and d.appointment_revision=a.revision;
  return jsonb_build_object('route','vaccines','vaccination_type',k);
 end if;
 return null;
end $function$;

do $guard$
begin
  if not exists (select 1 from pg_proc where oid='private.enqueue_care_expiry_milestones(date,bigint)'::regprocedure
    and md5(prosrc)='afdd30127d6092f00e01317c8e07195b' and prosecdef and proconfig=array['search_path=""']
    and pg_get_userbyid(proowner)='postgres' and proacl::text='{postgres=X/postgres}')
    or has_function_privilege('anon','private.enqueue_care_expiry_milestones(date,bigint)','execute')
    or has_function_privilege('authenticated','private.enqueue_care_expiry_milestones(date,bigint)','execute')
    then raise exception 'Unexpected reminder function state: enqueue_care_expiry_milestones'; end if;
  if not exists (select 1 from pg_proc where oid='private.enqueue_vet_appointment_v1(timestamp with time zone)'::regprocedure
    and md5(prosrc)='06a2e3cf9618f34fbdea75beee909eb9' and prosecdef and proconfig=array['search_path=""']
    and pg_get_userbyid(proowner)='postgres' and proacl::text='{postgres=X/postgres}')
    or has_function_privilege('anon','private.enqueue_vet_appointment_v1(timestamp with time zone)','execute')
    or has_function_privilege('authenticated','private.enqueue_vet_appointment_v1(timestamp with time zone)','execute')
    then raise exception 'Unexpected reminder function state: enqueue_vet_appointment_v1'; end if;
  if not exists (select 1 from pg_proc where oid='public.portal_vet_appointment_push_current_v1(uuid,bigint,text)'::regprocedure
    and md5(prosrc)='890a6ee4d5f576f3f54d0c523bb15467' and prosecdef and proconfig=array['search_path=""']
    and pg_get_userbyid(proowner)='postgres' and proacl::text='{postgres=X/postgres,service_role=X/postgres}')
    or has_function_privilege('anon','public.portal_vet_appointment_push_current_v1(uuid,bigint,text)','execute')
    or has_function_privilege('authenticated','public.portal_vet_appointment_push_current_v1(uuid,bigint,text)','execute')
    then raise exception 'Unexpected reminder function state: portal_vet_appointment_push_current_v1'; end if;
  if not exists (select 1 from pg_proc where oid='public.portal_passport_vet_notice_details_v1(uuid,bigint,bigint)'::regprocedure
    and md5(prosrc)='1bc4c1d7f55c9ba55f220543dee3b590' and prosecdef and proconfig=array['search_path=""']
    and pg_get_userbyid(proowner)='postgres' and proacl::text='{postgres=X/postgres,service_role=X/postgres}')
    or has_function_privilege('anon','public.portal_passport_vet_notice_details_v1(uuid,bigint,bigint)','execute')
    or has_function_privilege('authenticated','public.portal_passport_vet_notice_details_v1(uuid,bigint,bigint)','execute')
    then raise exception 'Unexpected reminder function state: portal_passport_vet_notice_details_v1'; end if;
end $guard$;
commit;
