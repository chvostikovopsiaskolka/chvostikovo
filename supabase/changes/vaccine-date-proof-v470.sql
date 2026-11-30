-- Candidate stage 1: fix false fresh-proof rejection without replacing any customer photo/date.
-- Additive, nullable internal column; no backfill or destructive data change.
-- Deploy only after complete release regressions and baseline readback.
DO $guard$
BEGIN
 IF (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.portal_save_vaccinations_v287(bigint,jsonb,date,boolean)'::regprocedure) IS DISTINCT FROM '867fb11b0ddce8bc27e477ad58fcb3e7' THEN RAISE EXCEPTION 'vaccination v470 baseline mismatch: portal_save_vaccinations_v287'; END IF;
 IF (SELECT md5(prosrc) FROM pg_proc WHERE oid='private.vaccination_change_v234()'::regprocedure) IS DISTINCT FROM '07213e0f24168ba1b1e0eb84e1e09fb7' THEN RAISE EXCEPTION 'vaccination v470 baseline mismatch: vaccination_change_v234'; END IF;
 IF (SELECT md5(prosrc) FROM pg_proc WHERE oid='private.proof_accept_20261015()'::regprocedure) IS DISTINCT FROM '89e953be1b59e5cb4db52b9c60f7d0f7' THEN RAISE EXCEPTION 'vaccination v470 baseline mismatch: proof_accept_20261015'; END IF;
 IF (SELECT md5(prosrc) FROM pg_proc WHERE oid='private.proof_delete_v392()'::regprocedure) IS DISTINCT FROM 'e676a94985c31ee9cb69ea85c17a55ac' THEN RAISE EXCEPTION 'vaccination v470 baseline mismatch: proof_delete_v392'; END IF;
 IF (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.portal_set_optional_l4(bigint,date)'::regprocedure) IS DISTINCT FROM '182c9ffda490e924475cc09142d16c56' THEN RAISE EXCEPTION 'vaccination v470 baseline mismatch: portal_set_optional_l4'; END IF;
END
$guard$;
ALTER TABLE private.vaccination_state_v234 ADD COLUMN IF NOT EXISTS date_proof_id bigint;
-- date_proof_id records the evidence consumed by the last successful date change.
-- accepted_proof_id retains its current-document/booking meaning.
-- Legacy NULL rows recover a genuinely later uploaded current proof.
CREATE OR REPLACE FUNCTION private.vaccination_proof_fresh_v470(
 p_proof bigint,p_uploaded timestamptz,p_accepted bigint,p_required bigint,p_changed timestamptz,p_date_proof bigint)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path='' AS $fresh$
 SELECT COALESCE(p_proof>0 AND (p_required IS NULL OR p_proof>p_required) AND
  CASE WHEN p_date_proof IS NOT NULL THEN p_proof>p_date_proof
  ELSE p_proof>p_accepted OR (p_proof=p_accepted AND p_uploaded>p_changed) END,false);
$fresh$;
REVOKE ALL ON FUNCTION private.vaccination_proof_fresh_v470(bigint,timestamptz,bigint,bigint,timestamptz,bigint) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION private.vaccination_change_v234()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  old_state private.vaccination_state_v234%rowtype;
  current_photo bigint;
  previous_photo bigint;
  proof_uploaded_at timestamptz;
  fresh_for_date boolean := false;
  fresh_for_l4 boolean := false;
  has_state boolean;
  initial_required_batch boolean := false;
begin
  if new.vaccination_type not in ('rabies','infectious','kennel_cough','lepto_l4') then return new; end if;
  select * into old_state
  from private.vaccination_state_v234
  where dog_id=new.dog_id and vaccination_type=new.vaccination_type for update;
  has_state:=found;
  select coalesce(max(id),0) into current_photo
  from public.vaccination_proofs where dog_id=new.dog_id and is_current=true;
  select uploaded_at into proof_uploaded_at from public.vaccination_proofs where id=current_photo and dog_id=new.dog_id and is_current;
  if not has_state then
    select coalesce(max(accepted_proof_id),0) into previous_photo
    from private.vaccination_state_v234 where dog_id=new.dog_id;
    -- This is true only when all three required types were initially inserted
    -- or legitimately updated in the same database transaction, BEFORE first L4.
    select count(*)=3 into initial_required_batch
    from private.vaccination_state_v234
    where dog_id=new.dog_id
      and vaccination_type in ('rabies','infectious','kennel_cough')
      and changed_at=transaction_timestamp();
    select current_photo>0 and coalesce(bool_and(
      private.vaccination_proof_fresh_v470(current_photo,proof_uploaded_at,s.accepted_proof_id,s.requires_proof_after_id,s.changed_at,s.date_proof_id)
      or (s.changed_at=transaction_timestamp() and s.date_proof_id=current_photo and s.requires_proof_after_id is null)),true)
      into fresh_for_l4 from private.vaccination_state_v234 s where s.dog_id=new.dog_id;
    insert into private.vaccination_state_v234
      (dog_id,vaccination_type,valid_until,accepted_proof_id,requires_proof_after_id,date_proof_id)
    values (new.dog_id,new.vaccination_type,new.valid_until,
      case when new.vaccination_type='lepto_l4' and not (initial_required_batch or fresh_for_l4) then previous_photo else current_photo end,
      case when new.vaccination_type='lepto_l4' and not (initial_required_batch or fresh_for_l4) then greatest(previous_photo,current_photo) else null end,
      case when new.vaccination_type='lepto_l4' and not (initial_required_batch or fresh_for_l4) then greatest(previous_photo,current_photo) else current_photo end)
    on conflict (dog_id,vaccination_type) do nothing;
    -- This was missing on first INSERT. The existing event trigger dispatches
    -- staff notifications and the admin's existing review list reads these rows.
    insert into public.portal_vaccination_review_events_v234
      (dog_id,vaccination_type,previous_valid_until,new_valid_until)
    values (new.dog_id,new.vaccination_type,null,new.valid_until)
    on conflict (dog_id,vaccination_type,new_valid_until)
      do update set created_at=now(),review_status='pending',reviewed_at=null,reviewed_by=null;
    return new;
  end if;
  if old_state.valid_until is distinct from new.valid_until then
    fresh_for_date:=private.vaccination_proof_fresh_v470(current_photo,proof_uploaded_at,old_state.accepted_proof_id,old_state.requires_proof_after_id,old_state.changed_at,old_state.date_proof_id);
    update private.vaccination_state_v234 set valid_until=new.valid_until,
      accepted_proof_id=case when fresh_for_date then current_photo else old_state.accepted_proof_id end,
      requires_proof_after_id=case when fresh_for_date then null else greatest(coalesce(old_state.requires_proof_after_id,0),old_state.accepted_proof_id,coalesce(old_state.date_proof_id,0),current_photo) end,
      date_proof_id=case when fresh_for_date then current_photo else greatest(coalesce(old_state.date_proof_id,0),old_state.accepted_proof_id,current_photo) end,
      changed_at=now()
    where dog_id=new.dog_id and vaccination_type=new.vaccination_type;
    insert into public.portal_vaccination_review_events_v234
      (dog_id,vaccination_type,previous_valid_until,new_valid_until)
    values(new.dog_id,new.vaccination_type,old_state.valid_until,new.valid_until)
    on conflict(dog_id,vaccination_type,new_valid_until)
      do update set created_at=now(),review_status='pending',reviewed_at=null,reviewed_by=null;
  end if;
  return new;
end
$function$;
CREATE OR REPLACE FUNCTION public.portal_save_vaccinations_v287(p_dog_id bigint, p_vaccinations jsonb, p_l4 date DEFAULT NULL::date, p_include_l4 boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare item jsonb; proof bigint; today date:=(now() at time zone 'Europe/Bratislava')::date; until_date date; kind text; proof_uploaded_at timestamptz;
begin
 PERFORM private.guard_customer_rpc_v336();

 if auth.uid() is null or not exists(select 1 from public.dogs d join public.customer_owner_links l on l.owner_id=d.owner_id where d.id=p_dog_id and l.user_id=auth.uid() and (l.allowed_dog_ids is null or d.id=any(l.allowed_dog_ids))) then raise exception 'Tento psík nie je priradený k vášmu účtu.'; end if;
 perform 1 from public.dogs where id=p_dog_id for update;
 if jsonb_typeof(p_vaccinations) is distinct from 'array' or jsonb_array_length(p_vaccinations)<>3 or (select count(distinct v->>'type') from jsonb_array_elements(p_vaccinations) v where v->>'type' in ('rabies','infectious','kennel_cough') and nullif(v->>'valid_until','') is not null)<>3 then raise exception 'Doplňte platnosť všetkých troch očkovaní.'; end if;
 perform 1 from public.vaccination_proofs where dog_id=p_dog_id and is_current for share;
 select coalesce(max(id),0) into proof from public.vaccination_proofs where dog_id=p_dog_id and is_current;
 if proof=0 then raise exception 'Nahrajte aktuálnu fotografiu očkovacieho preukazu.'; end if;
 select uploaded_at into proof_uploaded_at from public.vaccination_proofs where id=proof and dog_id=p_dog_id and is_current;
 if p_include_l4 and p_l4 is null and exists(select 1 from private.vaccination_state_v234 where dog_id=p_dog_id and vaccination_type='lepto_l4') then raise exception 'Evidovanú L4 nemožno odstrániť. Kontaktujte škôlku.'; end if;
 for item in select value from jsonb_array_elements(p_vaccinations || case when p_include_l4 and p_l4 is not null then jsonb_build_array(jsonb_build_object('type','lepto_l4','valid_until',p_l4)) else '[]'::jsonb end) loop
  kind:=item->>'type';until_date:=(item->>'valid_until')::date;
  if until_date<today then raise exception 'Očkovanie je po platnosti. Po preočkovaní zadajte nový dátum a aktuálnu fotografiu dokladu.'; end if;
  if kind='lepto_l4' and not exists(select 1 from private.vaccination_state_v234 where dog_id=p_dog_id and vaccination_type=kind) and exists(select 1 from private.vaccination_state_v234 s where s.dog_id=p_dog_id and not private.vaccination_proof_fresh_v470(proof,proof_uploaded_at,s.accepted_proof_id,s.requires_proof_after_id,s.changed_at,s.date_proof_id)) then raise exception 'Pri doplnení L4 treba aktuálnu novú fotografiu dokladu.';end if;
  if exists(select 1 from private.vaccination_state_v234 s where s.dog_id=p_dog_id and s.vaccination_type=kind and ((s.valid_until is distinct from until_date and not private.vaccination_proof_fresh_v470(proof,proof_uploaded_at,s.accepted_proof_id,s.requires_proof_after_id,s.changed_at,s.date_proof_id)) or (s.requires_proof_after_id is not null and proof<=s.requires_proof_after_id))) then raise exception 'Pri zmene dátumu treba aktuálnu novú fotografiu dokladu. Pôvodná fotografia nestačí.'; end if;
 end loop;
 delete from public.vaccinations where dog_id=p_dog_id and vaccination_type in ('rabies','infectious','kennel_cough');
 insert into public.vaccinations(dog_id,vaccination_type,valid_until,notes) select p_dog_id,v->>'type',(v->>'valid_until')::date,v->>'notes' from jsonb_array_elements(p_vaccinations) v;
 if p_include_l4 then perform public.portal_set_optional_l4(p_dog_id,p_l4); end if;
 insert into public.portal_dog_onboarding(user_id,dog_id,details_prompt_answered_at,details_prompt_skipped) values(auth.uid(),p_dog_id,now(),false) on conflict(user_id,dog_id) do update set details_prompt_answered_at=excluded.details_prompt_answered_at,details_prompt_skipped=false;
 return jsonb_build_object('dog_id',p_dog_id,'linked',true,'onboarding_complete',true,'vaccinations_atomic_v287',true);
end $function$;
