-- Restore previous function bodies only. The additive internal column is deliberately retained.
-- This rollback restores the old false rejection; do not execute as part of normal release.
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
    insert into private.vaccination_state_v234
      (dog_id,vaccination_type,valid_until,accepted_proof_id,requires_proof_after_id)
    values (new.dog_id,new.vaccination_type,new.valid_until,
      case when new.vaccination_type='lepto_l4' and not initial_required_batch
           then previous_photo else current_photo end,
      case when new.vaccination_type='lepto_l4' and not initial_required_batch
                 and previous_photo>0 and current_photo<=previous_photo
           then previous_photo else null end)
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
    update private.vaccination_state_v234 set valid_until=new.valid_until,
      accepted_proof_id=case
        when old_state.requires_proof_after_id is null and current_photo>old_state.accepted_proof_id
          then current_photo
        else old_state.accepted_proof_id end,
      requires_proof_after_id=case
        when old_state.requires_proof_after_id is not null and current_photo<=old_state.requires_proof_after_id
          then old_state.requires_proof_after_id
        when old_state.requires_proof_after_id is not null then null
        when current_photo>old_state.accepted_proof_id then null
        else old_state.accepted_proof_id end,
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
declare item jsonb; proof bigint; today date:=(now() at time zone 'Europe/Bratislava')::date; until_date date; kind text;
begin
 PERFORM private.guard_customer_rpc_v336();

 if auth.uid() is null or not exists(select 1 from public.dogs d join public.customer_owner_links l on l.owner_id=d.owner_id where d.id=p_dog_id and l.user_id=auth.uid() and (l.allowed_dog_ids is null or d.id=any(l.allowed_dog_ids))) then raise exception 'Tento psík nie je priradený k vášmu účtu.'; end if;
 perform 1 from public.dogs where id=p_dog_id for update;
 if jsonb_typeof(p_vaccinations) is distinct from 'array' or jsonb_array_length(p_vaccinations)<>3 or (select count(distinct v->>'type') from jsonb_array_elements(p_vaccinations) v where v->>'type' in ('rabies','infectious','kennel_cough') and nullif(v->>'valid_until','') is not null)<>3 then raise exception 'Doplňte platnosť všetkých troch očkovaní.'; end if;
 perform 1 from public.vaccination_proofs where dog_id=p_dog_id and is_current for share;
 select coalesce(max(id),0) into proof from public.vaccination_proofs where dog_id=p_dog_id and is_current;
 if proof=0 then raise exception 'Nahrajte aktuálnu fotografiu očkovacieho preukazu.'; end if;
 if p_include_l4 and p_l4 is null and exists(select 1 from private.vaccination_state_v234 where dog_id=p_dog_id and vaccination_type='lepto_l4') then raise exception 'Evidovanú L4 nemožno odstrániť. Kontaktujte škôlku.'; end if;
 for item in select value from jsonb_array_elements(p_vaccinations || case when p_include_l4 and p_l4 is not null then jsonb_build_array(jsonb_build_object('type','lepto_l4','valid_until',p_l4)) else '[]'::jsonb end) loop
  kind:=item->>'type';until_date:=(item->>'valid_until')::date;
  if until_date<today then raise exception 'Očkovanie je po platnosti. Po preočkovaní zadajte nový dátum a aktuálnu fotografiu dokladu.'; end if;
  if kind='lepto_l4' and not exists(select 1 from private.vaccination_state_v234 where dog_id=p_dog_id and vaccination_type=kind) and proof<=(select coalesce(max(accepted_proof_id),0) from private.vaccination_state_v234 where dog_id=p_dog_id) then raise exception 'Pri doplnení L4 treba aktuálnu novú fotografiu dokladu.';end if;
  if exists(select 1 from private.vaccination_state_v234 s where s.dog_id=p_dog_id and s.vaccination_type=kind and ((s.valid_until is distinct from until_date and proof<=s.accepted_proof_id) or (s.requires_proof_after_id is not null and proof<=s.requires_proof_after_id))) then raise exception 'Pri zmene dátumu treba aktuálnu novú fotografiu dokladu. Pôvodná fotografia nestačí.'; end if;
 end loop;
 delete from public.vaccinations where dog_id=p_dog_id and vaccination_type in ('rabies','infectious','kennel_cough');
 insert into public.vaccinations(dog_id,vaccination_type,valid_until,notes) select p_dog_id,v->>'type',(v->>'valid_until')::date,v->>'notes' from jsonb_array_elements(p_vaccinations) v;
 if p_include_l4 then perform public.portal_set_optional_l4(p_dog_id,p_l4); end if;
 insert into public.portal_dog_onboarding(user_id,dog_id,details_prompt_answered_at,details_prompt_skipped) values(auth.uid(),p_dog_id,now(),false) on conflict(user_id,dog_id) do update set details_prompt_answered_at=excluded.details_prompt_answered_at,details_prompt_skipped=false;
 return jsonb_build_object('dog_id',p_dog_id,'linked',true,'onboarding_complete',true,'vaccinations_atomic_v287',true);
end $function$;
