-- Local staff candidate. Apply only after passport-single-vaccine-pilot.sql.
begin;

create function public.portal_staff_passport_review_ids(
  p_staff_id uuid, p_user_id uuid, p_dog_id bigint, p_event_ids bigint[]
) returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.staff where user_id=p_staff_id and active) then
    raise exception 'Prístup len pre personál.';
  end if;
  if coalesce(cardinality(p_event_ids),0)>50 then raise exception 'Neplatný rozsah kontroly.'; end if;
  return coalesce((select jsonb_agg(id order by id) from public.portal_vaccination_review_events_v234
    where id=any(p_event_ids) and dog_id=p_dog_id and passport_submitted_by=p_user_id
      and passport_upload_id is not null and review_status='pending'),'[]'::jsonb);
end;
$$;

create function public.portal_staff_passport_review(
  p_staff_id uuid, p_user_id uuid, p_dog_id bigint, p_event_id bigint, p_decision text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
  event public.portal_vaccination_review_events_v234%rowtype;
  vaccination_id bigint;
  new_proof_id bigint;
  path text;
  current_date_record date;
begin
  perform 1 from public.staff where user_id=p_staff_id and active for share;
  if not found then raise exception 'Prístup len pre personál.'; end if;
  if p_decision is not null and p_decision not in ('approved','rejected') then raise exception 'Neplatné rozhodnutie.'; end if;

  -- Match the lock order of submission/bulk saves. The second reader observes
  -- the committed decision before evaluating its own approval or rejection.
  if p_decision is not null then
    perform 1 from public.dogs where id=p_dog_id for update;
    select * into event from public.portal_vaccination_review_events_v234
      where id=p_event_id and dog_id=p_dog_id and passport_submitted_by=p_user_id
        and passport_upload_id is not null for update;
  else
    select * into event from public.portal_vaccination_review_events_v234
      where id=p_event_id and dog_id=p_dog_id and passport_submitted_by=p_user_id
        and passport_upload_id is not null;
  end if;
  if not found then raise exception 'Návrh nebol nájdený.'; end if;

  if event.review_status='reviewed' then
    if p_decision is not null and event.passport_decision=p_decision then
      return jsonb_build_object('decision',event.passport_decision);
    end if;
    raise exception 'O návrhu už bolo rozhodnuté.';
  end if;

  path:=format('dogs/%s/passport-drafts/%s/%s.jpg',p_dog_id,event.vaccination_type,event.passport_upload_id);
  if p_decision is null then
    return jsonb_build_object('previous_valid_until',event.previous_valid_until,'proposed_valid_until',event.passport_proposed_until,
      'proof_path',case when exists (select 1 from storage.objects where bucket_id='vaccination-proof-photos' and name=path)
        then path end);
  end if;

  if p_decision='approved' then
    -- Scope is checked again at the write boundary, even if the queue was opened
    -- before the customer lost their permitted link.
    perform 1 from public.customer_owner_links l join public.dogs d on d.owner_id=l.owner_id
      where l.user_id=p_user_id and d.id=p_dog_id for share of l;
    perform 1 from public.customer_profiles where user_id=p_user_id for share;
    perform 1 from auth.users where id=p_user_id for share;
    perform public.portal_passport_vaccine_detail(p_user_id,p_dog_id,event.vaccination_type);
    perform 1 from public.vaccinations
      where dog_id=p_dog_id and vaccination_type=event.vaccination_type for update;
    -- The scoped document does not replace any shared photographs or qualify
    -- as a bulk proof for the other types.
    perform 1 from public.vaccination_proofs where dog_id=p_dog_id and is_current for share;
    if not found then raise exception 'Preukaz nemá pôvodný spoločný doklad. Použite bežnú kontrolu.'; end if;
    perform 1 from private.vaccination_state_v234
      where dog_id=p_dog_id and vaccination_type=event.vaccination_type for update;
    select min(id),max(valid_until) into vaccination_id,current_date_record from public.vaccinations
      where dog_id=p_dog_id and vaccination_type=event.vaccination_type
      having count(*)<=1;
    if not found or current_date_record is distinct from event.previous_valid_until
      or private.passport_vaccine_baseline(p_dog_id,event.vaccination_type) is distinct from event.passport_baseline_token then
      raise exception 'Očkovanie sa od odoslania zmenilo. Obnovte kontrolu.';
    end if;
    if event.passport_proposed_until<(now() at time zone 'Europe/Bratislava')::date then
      raise exception 'Navrhnutá platnosť už uplynula.';
    end if;
    perform 1 from storage.objects where bucket_id='vaccination-proof-photos' and name=path for share;
    if not found then raise exception 'Fotografia návrhu nie je dostupná.'; end if;
    insert into public.vaccination_proofs
      (dog_id,uploaded_by,batch_id,storage_path,source,is_current,passport_vaccination_type,passport_review_event_id)
    values(p_dog_id,event.passport_submitted_by,event.passport_upload_id,path,'customer',false,event.vaccination_type,event.id)
    returning id into new_proof_id;

    -- Publish one verified projection before the legacy date trigger runs. It
    -- observes the same approved date and creates no duplicate legacy event.
    insert into private.vaccination_state_v234
      (dog_id,vaccination_type,valid_until,accepted_proof_id,date_proof_id,requires_proof_after_id,changed_at)
    values(p_dog_id,event.vaccination_type,event.passport_proposed_until,new_proof_id,new_proof_id,null,now())
    on conflict(dog_id,vaccination_type) do update set valid_until=excluded.valid_until,
      accepted_proof_id=excluded.accepted_proof_id,date_proof_id=excluded.date_proof_id,
      requires_proof_after_id=null,changed_at=excluded.changed_at;
    if vaccination_id is null then
      insert into public.vaccinations(dog_id,vaccination_type,valid_until)
      values(p_dog_id,event.vaccination_type,event.passport_proposed_until);
    else
      update public.vaccinations set valid_until=event.passport_proposed_until where id=vaccination_id;
    end if;
  end if;

  update public.portal_vaccination_review_events_v234
    set review_status='reviewed',passport_decision=p_decision,reviewed_at=now(),reviewed_by=p_staff_id
    where id=event.id;
  return jsonb_build_object('decision',p_decision);
end;
$$;

revoke all on function public.portal_staff_passport_review_ids(uuid,uuid,bigint,bigint[]) from public,anon,authenticated;
revoke all on function public.portal_staff_passport_review(uuid,uuid,bigint,bigint,text) from public,anon,authenticated;
grant execute on function public.portal_staff_passport_review_ids(uuid,uuid,bigint,bigint[]) to service_role;
grant execute on function public.portal_staff_passport_review(uuid,uuid,bigint,bigint,text) to service_role;
commit;
