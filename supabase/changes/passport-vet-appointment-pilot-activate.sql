-- Separate activation: run ONLY after approved DDL, deployed gated edge paths and verified notification consent/trigger.
-- UTC schedule runs every 15 minutes. Server determines Europe/Bratislava date/time (DST-safe).
select cron.schedule('chvostikovo-vet-appointment-pilot-v1','*/15 * * * *','select private.enqueue_vet_appointment_v1();');
