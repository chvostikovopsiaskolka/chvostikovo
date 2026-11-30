DO $guard$
BEGIN
 IF (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.portal_request_booking(bigint,date,text)'::regprocedure) IS DISTINCT FROM '6ff733dc270ba4ab7ef2e9b3f6b300c4' OR
 (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.portal_approve_booking_group_v244(uuid)'::regprocedure) IS DISTINCT FROM '3966f85aa8189ba074757e510114e530' THEN
 RAISE EXCEPTION 'vaccination booking v470 baseline mismatch'; END IF;
END
$guard$;
-- Booking-only tolerance: real prior public.visits row, not a reservation or account creation.
-- Does not change any vaccination expiry date or certify attendance after expiry.
CREATE OR REPLACE FUNCTION private.portal_vaccine_booking_floor_v470(p_dog_id bigint,p_day date)
RETURNS date LANGUAGE sql STABLE SET search_path='' AS $floor$
 SELECT p_day - CASE WHEN EXISTS(
  SELECT 1 FROM public.visits v
  WHERE v.dog_id=p_dog_id AND v.visit_date <= (now() at time zone 'Europe/Bratislava')::date
 ) THEN 20 ELSE 0 END;
$floor$;
REVOKE ALL ON FUNCTION private.portal_vaccine_booking_floor_v470(bigint,date) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.portal_request_booking(p_dog_id bigint, p_reservation_date date, p_taxi_mode text DEFAULT 'none'::text)
 RETURNS customer_booking_requests
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := (select auth.uid());
  v_now_local timestamp := now() at time zone 'Europe/Bratislava';
  v_deadline timestamp;
  v_booking_late_exception boolean := false;
  v_capacity integer := private.daycare_default_capacity_v322();
  v_taken integer := 0;
  v_pass public.passes%rowtype;
  v_future_pass_count integer := 0;
  v_row public.customer_booking_requests%rowtype;
  v_taxi_mode text := coalesce(nullif(btrim(p_taxi_mode), ''), 'none');
  v_taxi_amount numeric(10,2);
  v_default_entry_type text;
begin
 PERFORM private.guard_customer_rpc_v336();

  perform pg_advisory_xact_lock_shared(hashtextextended('default-capacity-v322',7241));
  perform private.lock_pool_v244(p_dog_id);
  if private.shared_dog_v244(p_dog_id) and current_setting('chvostikovo.shared_quote_v257',true) is distinct from '1' then raise exception 'Obnovte aplikáciu a skontrolujte rozdelenie vstupov spoločnej permanentky.';end if;
  if v_uid is null then raise exception 'Najprv sa prihláste.'; end if;
  if v_taxi_mode not in ('none', 'pickup', 'dropoff', 'pickup_dropoff') then
    raise exception 'Neplatná voľba taxi.';
  end if;
  v_taxi_amount := case v_taxi_mode when 'pickup' then 5 when 'dropoff' then 5 when 'pickup_dropoff' then 10 else 0 end;

  if p_reservation_date <= v_now_local::date
     or extract(isodow from p_reservation_date) not between 1 and 5
     or p_reservation_date > (date_trunc('month', v_now_local) + interval '2 months - 1 day')::date then
    raise exception 'Rezervovať je možné pracovné dni do konca nasledujúceho mesiaca.';
  end if;

  v_deadline := (p_reservation_date - 1)::timestamp + time '19:00';

  select d.default_entry_type, coalesce(d.booking_late_exception,false)
    into v_default_entry_type,v_booking_late_exception
  from public.customer_owner_links l
  join public.dogs d on d.owner_id = l.owner_id AND (l.allowed_dog_ids IS NULL OR d.id=ANY(l.allowed_dog_ids))
  where l.user_id = v_uid
    and d.id = p_dog_id
    and d.active = true
  limit 1;

  if v_default_entry_type is null then
    raise exception 'Tento psík nie je priradený k vášmu účtu.';
  end if;
  if v_now_local >= v_deadline then
    raise exception 'Žiadosť o rezerváciu môžete odoslať najneskôr deň vopred do 19:00. Potom nám napíšte správu.';
  end if;

  if exists (
    select 1
    from (values ('rabies'::text),('infectious'::text),('kennel_cough'::text)) required(vaccination_type)
    where not exists (
      select 1
      from public.vaccinations v
      where v.dog_id = p_dog_id
        and v.vaccination_type = required.vaccination_type
        and v.valid_until is not null
        and v.valid_until >= private.portal_vaccine_booking_floor_v470(p_dog_id,p_reservation_date)
    )
  ) then
    raise exception 'Pred rezerváciou aktualizujte alebo doplňte povinné očkovania.';
  end if;

  if exists (select 1 from private.vaccination_state_v234 s where s.dog_id=p_dog_id and s.vaccination_type='lepto_l4')
    and not exists (select 1 from public.vaccinations v where v.dog_id=p_dog_id and v.vaccination_type='lepto_l4' and v.valid_until>=private.portal_vaccine_booking_floor_v470(p_dog_id,p_reservation_date)) then
    raise exception 'Leptospiróza L4 nie je platná v deň návštevy. Aktualizujte dátum aj fotografiu očkovania.';
  end if;
  if exists (select 1 from private.vaccination_state_v234 s where s.dog_id=p_dog_id and s.requires_proof_after_id is not null) then
    raise exception 'Po obnovení očkovania nahrajte novú fotografiu očkovacieho preukazu.';
  end if;
  if not exists (
    select 1
    from public.vaccination_proofs vp
    where vp.dog_id = p_dog_id
      and vp.is_current = true
  ) then
    raise exception 'Pred rezerváciou nahrajte aspoň jednu fotografiu očkovacieho preukazu.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_reservation_date::text, 7241));

  if exists (
    select 1 from public.reservations r
    where r.dog_id = p_dog_id
      and r.reservation_date = p_reservation_date
      and r.status = 'booked'
  ) or exists (
    select 1 from public.customer_booking_requests q
    where q.dog_id = p_dog_id
      and q.reservation_date = p_reservation_date
      and q.status in ('pending', 'approved', 'cancel_requested')
  ) then
    raise exception 'Psík už má na tento deň rezerváciu alebo žiadosť čakajúcu na potvrdenie.';
  end if;

  select coalesce(s.capacity, private.daycare_default_capacity_v322()) into v_capacity
  from (select p_reservation_date as day) x
  left join public.portal_day_settings s on s.day = x.day;

  if exists (
    select 1 from public.portal_day_settings
    where day = p_reservation_date and bookings_open = false
  ) then
    raise exception 'Rezervácie na tento deň sú zatvorené.';
  end if;

  select
    (select count(*) from public.reservations r where r.reservation_date = p_reservation_date and r.status = 'booked') +
    (select count(*) from public.customer_booking_requests q where q.reservation_date = p_reservation_date and q.status = 'pending')
  into v_taken;

  if v_taken >= v_capacity then
    raise exception 'Na tento deň už nie je voľné miesto.';
  end if;

  insert into public.customer_booking_requests(
    user_id,dog_id,reservation_date,projected_entry_number,
    projected_pass_total,taxi_mode,taxi_amount
  ) values (v_uid,p_dog_id,p_reservation_date,null,null,v_taxi_mode,v_taxi_amount)
  returning * into v_row;
  perform private.replan_dog_reservations(p_dog_id,v_now_local::date);
  select * into v_row from public.customer_booking_requests where id=v_row.id;

  return v_row;
exception
  when unique_violation then
    raise exception 'Psík už má na tento deň rezerváciu alebo žiadosť čakajúcu na potvrdenie.';
end;
$function$;
CREATE OR REPLACE FUNCTION public.portal_approve_booking_group_v244(p_group_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE q public.customer_booking_requests%rowtype; own bigint; out_rows jsonb:='[]';
BEGIN
 PERFORM pg_advisory_xact_lock_shared(hashtextextended('default-capacity-v322',7241));
 IF NOT EXISTS(SELECT 1 FROM public.staff WHERE user_id=auth.uid() AND active) THEN RAISE EXCEPTION 'Prístup len pre personál.'; END IF;
 SELECT * INTO q FROM public.customer_booking_requests WHERE booking_group_id=p_group_id ORDER BY id LIMIT 1;
 IF q.id IS NULL THEN RAISE EXCEPTION 'Spoločná rezervácia sa nenašla.'; END IF;
 own:=private.lock_pool_v244(q.dog_id);
 IF EXISTS(SELECT 1 FROM public.customer_booking_requests WHERE booking_group_id=p_group_id AND status NOT IN ('pending','approved','cancelled','rejected')) THEN RAISE EXCEPTION 'Spoločná rezervácia vyžaduje kontrolu personálom.'; END IF;
 IF EXISTS(SELECT 1 FROM public.customer_booking_requests WHERE booking_group_id=p_group_id AND status='pending') THEN
  PERFORM pg_catalog.pg_advisory_xact_lock(hashtextextended(q.reservation_date::text,7241));
  IF EXISTS(SELECT 1 FROM public.portal_day_settings WHERE day=q.reservation_date AND NOT bookings_open) OR
   ((SELECT count(*) FROM public.reservations WHERE reservation_date=q.reservation_date AND status='booked')+
    (SELECT count(*) FROM public.customer_booking_requests WHERE reservation_date=q.reservation_date AND status='pending'))>
    coalesce((SELECT capacity FROM public.portal_day_settings WHERE day=q.reservation_date),private.daycare_default_capacity_v322()) THEN
    RAISE EXCEPTION 'Kapacita alebo dostupnosť dňa sa zmenila. Overte rezervácie pred schválením.';
  END IF;
 END IF;
 PERFORM set_config('chvostikovo.group_approval_v244','1',true);
 FOR q IN SELECT * FROM public.customer_booking_requests WHERE booking_group_id=p_group_id AND status IN ('pending','approved') ORDER BY dog_id FOR UPDATE LOOP
  IF NOT private.owns_dog_v244(q.user_id,q.dog_id) THEN RAISE EXCEPTION 'Oprávnenie rezervovať psíka sa zmenilo.'; END IF;
  IF EXISTS(SELECT 1 FROM unnest(ARRAY['rabies','infectious','kennel_cough']) typ WHERE NOT EXISTS(SELECT 1 FROM public.vaccinations v WHERE v.dog_id=q.dog_id AND v.vaccination_type=typ AND v.valid_until>=private.portal_vaccine_booking_floor_v470(q.dog_id,q.reservation_date)))
   OR EXISTS(SELECT 1 FROM private.vaccination_state_v234 s WHERE s.dog_id=q.dog_id AND (s.requires_proof_after_id IS NOT NULL OR s.vaccination_type='lepto_l4' AND NOT EXISTS(SELECT 1 FROM public.vaccinations v WHERE v.dog_id=q.dog_id AND v.vaccination_type='lepto_l4' AND v.valid_until>=private.portal_vaccine_booking_floor_v470(q.dog_id,q.reservation_date)))) THEN RAISE EXCEPTION 'Očkovanie niektorého psíka vyžaduje kontrolu.'; END IF;
  SELECT * INTO q FROM public.portal_approve_booking(q.id,NULL);
  out_rows:=out_rows||to_jsonb(q);
 END LOOP;
 PERFORM set_config('chvostikovo.group_approval_v244','',true);
 RETURN out_rows;
END $function$;
