-- Read only. No path, owner, dog or proof identifiers leave the query.
-- Run on the approved isolated restore. A changed baseline requires review.
with bindings as (
 select s.dog_id,s.vaccination_type,s.date_proof_id,s.accepted_proof_id,
   d.id is not null as exact_date,a.id is not null as same_dog_accepted,
   d.passport_vaccination_type is not null as typed_date
 from private.vaccination_state_v234 s
 left join public.vaccination_proofs d on d.id=s.date_proof_id and d.dog_id=s.dog_id
  and (d.passport_vaccination_type is null or d.passport_vaccination_type=s.vaccination_type)
 left join public.vaccination_proofs a on a.id=s.accepted_proof_id and a.dog_id=s.dog_id
), current_gallery as (
 select p.dog_id,p.id,count(distinct b.vaccination_type) as linked_types
 from public.vaccination_proofs p left join bindings b on b.dog_id=p.dog_id
  and p.id in (b.date_proof_id,b.accepted_proof_id)
 where p.is_current and p.passport_vaccination_type is null group by p.dog_id,p.id
), accepted as (
 select accepted_proof_id,count(distinct vaccination_type) as types
 from bindings where same_dog_accepted group by accepted_proof_id
), totals as (
 select count(*) as states,count(*) filter(where exact_date) as date_links,
  count(*) filter(where typed_date) as typed_dates,
  count(*) filter(where date_proof_id is null and same_dog_accepted) as accepted_only,
  count(*) filter(where (date_proof_id is not null and not exact_date)
    or (accepted_proof_id is not null and not same_dog_accepted)
    or not (exact_date or same_dog_accepted)) as invalid_links,
  (select count(*) from accepted) as accepted_docs,
  (select count(*) from accepted where types>1) as shared_docs,
  (select count(distinct dog_id) from current_gallery) as gallery_dogs,
  (select count(*) from current_gallery) as photos,
  (select count(*) from current_gallery where linked_types=0) as unassigned,
  (select count(*) from current_gallery where linked_types=1) as single_type,
  (select count(*) from current_gallery where linked_types>1) as multi_type
 from bindings
)
select totals.*, row(states,date_links,typed_dates,accepted_only,invalid_links,accepted_docs,
 shared_docs,gallery_dogs,photos,unassigned,single_type,multi_type)
 = row(72,14,2,58,0,33,23,25,66,36,8,22) as matches_reviewed_snapshot from totals;
