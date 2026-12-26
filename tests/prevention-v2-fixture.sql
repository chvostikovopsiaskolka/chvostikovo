do $$ begin if not exists(select from pg_roles where rolname='anon') then create role anon;end if;if not exists(select from pg_roles where rolname='authenticated') then create role authenticated;end if;if not exists(select from pg_roles where rolname='service_role') then create role service_role;end if;end $$;
create schema auth;create schema private;
create table auth.users(id uuid primary key,email_confirmed_at timestamptz,banned_until timestamptz);
create table public.customer_profiles(user_id uuid,status text);
create table public.dogs(id bigint primary key,owner_id bigint,active bool);
create table public.customer_owner_links(user_id uuid,owner_id bigint,allowed_dog_ids bigint[]);
create table private.customer_access_controls_v336(user_id uuid,blocked bool);
create table private.passport_extras_pilot_binding_v1(singleton bool primary key,enabled bool, writes_enabled bool,user_id uuid,dog_id bigint);
create table private.passport_extras_pilot_chip_v1(dog_id bigint primary key,chip_number text,updated_at timestamptz default now());
create table private.passport_extras_pilot_prevention_v1(dog_id bigint references public.dogs(id) on delete cascade, entry_id uuid,kind text check(kind in ('deworming','external_parasites')),status text check(status in ('planned','done')),treatment_on date,remind_on date,updated_at timestamptz default now(),primary key(dog_id,entry_id),check(remind_on is null or (status='planned' and remind_on<=treatment_on)));
create table public.portal_notifications(id bigint generated always as identity primary key,recipient_user_id uuid,notification_type text,title text,body text,entity_type text,entity_id bigint,event_key text,visible_from date,visible_until date,read_at timestamptz,push_title text,push_body text);
create unique index on public.portal_notifications(recipient_user_id,event_key) where event_key is not null;
CREATE OR REPLACE FUNCTION private.passport_extras_pilot_scope_v1(p_user_id uuid, p_dog_id bigint)
 RETURNS TABLE(writes_enabled boolean)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
    select b.writes_enabled
    from private.passport_extras_pilot_binding_v1 b
    join auth.users u on u.id=b.user_id
    join public.customer_profiles p on p.user_id=u.id and p.status='active'
    join public.dogs d on d.id=b.dog_id and d.active is true
    where b.singleton and b.enabled and b.user_id=p_user_id and b.dog_id=p_dog_id
      and u.email_confirmed_at is not null
      and (u.banned_until is null or u.banned_until<=now())
      and not exists (
        select 1 from private.customer_access_controls_v336 c where c.user_id=u.id and c.blocked
      )
      and exists (
        select 1 from public.customer_owner_links l
        where l.user_id=u.id and l.owner_id=d.owner_id
          and (l.allowed_dog_ids is null or d.id=any(l.allowed_dog_ids))
      );
$function$
;
CREATE OR REPLACE FUNCTION public.portal_passport_extras_pilot_chip_v1(p_user_id uuid, p_dog_id bigint, p_chip_number text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare can_write boolean;
begin
  perform 1 from private.passport_extras_pilot_binding_v1 b
  where b.singleton and b.user_id=p_user_id and b.dog_id=p_dog_id and b.enabled and b.writes_enabled
  for share;
  select s.writes_enabled into can_write from private.passport_extras_pilot_scope_v1(p_user_id,p_dog_id) s;
  if can_write is distinct from true then raise exception 'Preukaz nie je dostupný.' using errcode='42501'; end if;
  if p_chip_number is null then
    delete from private.passport_extras_pilot_chip_v1 where dog_id=p_dog_id;
  elsif p_chip_number !~ '^[0-9]{15}$' then
    raise exception 'Číslo čipu musí mať 15 číslic.' using errcode='22023';
  else
    insert into private.passport_extras_pilot_chip_v1(dog_id,chip_number) values(p_dog_id,p_chip_number)
      on conflict(dog_id) do update set chip_number=excluded.chip_number,updated_at=now()
      where passport_extras_pilot_chip_v1.chip_number is distinct from excluded.chip_number;
  end if;
  return public.portal_passport_extras_pilot_get_v1(p_user_id,p_dog_id);
end; $function$
;
CREATE OR REPLACE FUNCTION public.portal_passport_extras_pilot_get_v1(p_user_id uuid, p_dog_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare can_write boolean;
begin
  select s.writes_enabled into can_write from private.passport_extras_pilot_scope_v1(p_user_id,p_dog_id) s;
  if not found then raise exception 'Preukaz nie je dostupný.' using errcode='42501'; end if;
  return jsonb_build_object(
    'chip_number', (select c.chip_number from private.passport_extras_pilot_chip_v1 c where c.dog_id=p_dog_id),
    'prevention', coalesce((
      select jsonb_agg(to_jsonb(a) order by a.treatment_on desc,a.entry_id desc)
      from (
        select v.entry_id,v.kind,v.status,v.treatment_on,v.remind_on
        from private.passport_extras_pilot_prevention_v1 v
        where v.dog_id=p_dog_id
        order by v.treatment_on desc,v.entry_id desc limit 100
      ) a
    ),'[]'::jsonb),
    'writes_enabled',can_write
  );
end; $function$
;
CREATE OR REPLACE FUNCTION public.portal_passport_extras_pilot_prevention_v1(p_user_id uuid, p_dog_id bigint, p_entry_id uuid, p_kind text, p_status text, p_treatment_on date, p_remind_on date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare can_write boolean;
begin
  -- Serializes the bounded history check for concurrent writes of this pilot.
  perform 1 from private.passport_extras_pilot_binding_v1 b
  where b.singleton and b.user_id=p_user_id and b.dog_id=p_dog_id and b.enabled and b.writes_enabled
  for update;
  select s.writes_enabled into can_write from private.passport_extras_pilot_scope_v1(p_user_id,p_dog_id) s;
  if can_write is distinct from true then raise exception 'Preukaz nie je dostupný.' using errcode='42501'; end if;
  if p_entry_id is null or p_kind is null or p_kind not in ('deworming','external_parasites')
    or p_status is null or p_status not in ('planned','done') or p_treatment_on is null
    or p_treatment_on not between date '1900-01-01' and date '2199-12-31'
    or (p_status='done' and p_treatment_on>(now() at time zone 'Europe/Bratislava')::date)
    or (p_remind_on is not null and (p_status<>'planned' or p_remind_on>p_treatment_on or p_remind_on<date '1900-01-01')) then
    raise exception 'Skontrolujte údaje prevencie.' using errcode='22023';
  end if;
  if not exists (select 1 from private.passport_extras_pilot_prevention_v1 where dog_id=p_dog_id and entry_id=p_entry_id)
    and (select count(*) from private.passport_extras_pilot_prevention_v1 where dog_id=p_dog_id)>=100 then
    raise exception 'História prevencie je plná.' using errcode='54000';
  end if;
  insert into private.passport_extras_pilot_prevention_v1(dog_id,entry_id,kind,status,treatment_on,remind_on)
    values(p_dog_id,p_entry_id,p_kind,p_status,p_treatment_on,p_remind_on)
    on conflict(dog_id,entry_id) do update set kind=excluded.kind,status=excluded.status,
      treatment_on=excluded.treatment_on,remind_on=excluded.remind_on,updated_at=now()
      where (passport_extras_pilot_prevention_v1.kind,passport_extras_pilot_prevention_v1.status,
             passport_extras_pilot_prevention_v1.treatment_on,passport_extras_pilot_prevention_v1.remind_on)
        is distinct from (excluded.kind,excluded.status,excluded.treatment_on,excluded.remind_on);
  return public.portal_passport_extras_pilot_get_v1(p_user_id,p_dog_id);
end; $function$
;
