-- V626 candidate only: existing private notification functions and single existing cron job.
-- No data backfill, no sending test pushes, no change to Aria access.
-- Apply only after isolated synthetic validation and explicit production approval.
BEGIN;
DO $preflight$
BEGIN
  IF md5(pg_get_functiondef('private.enqueue_care_expiry_milestones(date,bigint)'::regprocedure)) IS DISTINCT FROM 'ecafa39b970dbdc4ea713fb85f5d424e' THEN RAISE EXCEPTION 'Baseline changed: enqueue_care_expiry_milestones'; END IF;
  IF md5(pg_get_functiondef('private.enqueue_vet_appointment_v1(timestamp with time zone)'::regprocedure)) IS DISTINCT FROM '08b40ce87c063a8b1873a0f973655245' THEN RAISE EXCEPTION 'Baseline changed: enqueue_vet_appointment_v1'; END IF;
  IF md5(pg_get_functiondef('private.enqueue_visit_reminders()'::regprocedure)) IS DISTINCT FROM '7909bb29cce2e235401401d3556e7aaa' THEN RAISE EXCEPTION 'Baseline changed: enqueue_visit_reminders'; END IF;
  IF (SELECT count(*) FROM cron.job WHERE jobname='chvostikovo-visit-reminders-1915' AND schedule='15 * * * *' AND active) <> 1 THEN RAISE EXCEPTION 'Existing visit schedule baseline changed'; END IF;
END
$preflight$;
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
      ||case when exists (select 1 from private.passport_vet_contact vc where vc.dog_id=grouped.dog_id and nullif(btrim(vc.clinic_name),'') is not null)
        then '. Zavolajte na recepciu veteriny a naplánujte si preočkovanie.'
        else '. Naplánujte si preočkovanie včas.' end
      ||' Po preočkovaní doplňte novú platnosť v aplikácii.',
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
      ||case when exists (select 1 from private.passport_vet_contact vc where vc.dog_id=grouped.dog_id and nullif(btrim(vc.clinic_name),'') is not null)
        then '. Zavolajte na recepciu veteriny a naplánujte si preočkovanie.'
        else '. Naplánujte si preočkovanie včas.' end
      ||' Po preočkovaní doplňte novú platnosť v aplikácii.'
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
CREATE OR REPLACE FUNCTION private.enqueue_visit_reminders()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE local_now timestamp:=clock_timestamp() AT TIME ZONE 'Europe/Bratislava'; inserted integer;
BEGIN
 IF extract(hour FROM local_now)<>18 OR extract(minute FROM local_now)<>30 THEN RETURN 0; END IF;
 INSERT INTO public.portal_notifications(recipient_user_id,notification_type,title,body,entity_type,entity_id,event_key,visible_from,visible_until,push_title,push_body,read_at)
 SELECT c.recipient_user_id,'visit_reminder','Zajtra sa tešíme na vášho psíka 🐾',c.body,'reservation',c.reservation_id,
 'visit-reminder:'||c.dog_id::text||':'||(local_now::date+1)::text,local_now::date,local_now::date+1,
 'Zajtra sa tešíme na vášho psíka 🐾',c.body,clock_timestamp()
 FROM private.visit_reminder_candidates(local_now::date+1) c
 ON CONFLICT(recipient_user_id,event_key) WHERE event_key IS NOT NULL DO NOTHING;
 GET DIAGNOSTICS inserted=ROW_COUNT;RETURN inserted;
END;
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
           (a.scheduled_on=local_now::date and a.purpose='vaccination' and local_now>=a.scheduled_on+a.scheduled_time+interval '1 hour'))
    for update of a
  ), notices as (
    select a.*,case when a.scheduled_on=local_now::date+1 then 'before' else 'vaccination' end as stage from eligible a
  ) insert into public.portal_notifications(recipient_user_id,notification_type,title,body,entity_type,entity_id,event_key,visible_from,visible_until,push_title,push_body,read_at)
  select recipient_user_id,case stage when 'before' then 'vet_appointment_before' else 'vet_appointment_vaccination' end,
    case stage when 'before' then 'Zajtra máte termín u veterinára' else 'Aktualizujte očkovania po návšteve' end,
    case stage when 'before' then 'Dohodnutý termín je zajtra o '||left(scheduled_time::text,5)||'.' else 'Ak ste boli na očkovaní, doplňte novú platnosť a fotografiu v preukaze psíka.' end,
    'dog',dog_id,'vet-appointment:'||appointment_id||':'||revision||':'||stage,local_now::date,local_now::date,
    'Chvostíkovo','Máte pripomienku k preukazu psíka.',case when stage='before' then p_now else null end
    from notices n where not exists(select from public.portal_notifications old where old.recipient_user_id=n.recipient_user_id and
      old.event_key like 'vet-appointment:'||n.appointment_id::text||':%:'||n.stage and old.visible_from=local_now::date)
  on conflict(recipient_user_id,event_key) where event_key is not null do nothing;
  get diagnostics inserted=row_count;return inserted;
end $function$;

-- Keep the same single scheduling row and command; local hour/time guard handles DST.
SELECT cron.alter_job(job_id := (SELECT jobid FROM cron.job WHERE jobname='chvostikovo-visit-reminders-1915'), schedule := '30 * * * *');
COMMIT;
