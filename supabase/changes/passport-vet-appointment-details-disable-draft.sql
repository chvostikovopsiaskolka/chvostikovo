-- Reversible operational kill switch only; retain saved details for the owner, no DROP or mass deletion.
begin;
update private.passport_vet_details_config_v1 set enabled=false,pilot_user_id=null,pilot_dog_id=null where singleton;
commit;
