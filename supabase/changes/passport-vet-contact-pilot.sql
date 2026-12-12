begin;
create table private.passport_vet_contact (
  dog_id bigint primary key references public.dogs(id) on delete cascade,
  clinic_name text not null check (char_length(btrim(clinic_name)) between 1 and 150),
  clinic_address text not null check (char_length(btrim(clinic_address)) between 1 and 300),
  reception_phone text not null check (reception_phone ~ '^[+][1-9][0-9]{7,14}$')
);
alter table private.passport_vet_contact enable row level security;
revoke all on private.passport_vet_contact from public, anon, authenticated;
create function public.portal_passport_vet_contact(
  p_user_id uuid, p_dog_id bigint, p_contact jsonb default null
) returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not exists (
    select from public.dogs d
    join public.customer_owner_links l on l.owner_id=d.owner_id
    join public.customer_profiles p on p.user_id=l.user_id
    join auth.users u on u.id=p.user_id
    where d.id=p_dog_id and d.active and p.status='active' and u.email_confirmed_at is not null
      and l.user_id=p_user_id and (l.allowed_dog_ids is null or d.id=any(l.allowed_dog_ids))
  ) then raise exception 'Veterinár nie je dostupný.' using errcode='42501'; end if;
  if p_contact is not null then
    if jsonb_typeof(p_contact) <> 'object' or
      jsonb_typeof(p_contact->'name') is distinct from 'string' or
      jsonb_typeof(p_contact->'address') is distinct from 'string' or
      jsonb_typeof(p_contact->'phone') is distinct from 'string'
      then raise exception 'Neplatné údaje ambulancie.' using errcode='22023'; end if;
    insert into private.passport_vet_contact(dog_id,clinic_name,clinic_address,reception_phone)
    values(p_dog_id,btrim(p_contact->>'name'),btrim(p_contact->>'address'),p_contact->>'phone')
    on conflict(dog_id) do update set clinic_name=excluded.clinic_name,
      clinic_address=excluded.clinic_address,reception_phone=excluded.reception_phone;
  end if;
  return (select jsonb_build_object('name',v.clinic_name,'address',v.clinic_address,'phone',v.reception_phone)
    from private.passport_vet_contact v where v.dog_id=p_dog_id);
end;
$$;
revoke all on function public.portal_passport_vet_contact(uuid,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.portal_passport_vet_contact(uuid,bigint,jsonb) to service_role;
commit;
