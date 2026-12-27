-- REVIEW-ONLY rollback / emergency kill switch. Preserve historical records and photos.
begin;
update private.passport_prevention_config_v2 set reminders_enabled=false,enabled=false where singleton;
update public.portal_notifications n
set read_at=coalesce(n.read_at,clock_timestamp()),visible_until=(clock_timestamp() at time zone 'Europe/Bratislava')::date-1
where n.notification_type='prevention_repeat' and n.entity_type='dog'
and n.visible_until >= (clock_timestamp() at time zone 'Europe/Bratislava')::date;
commit;
