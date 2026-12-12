-- Disable the RPC after rolling back the Edge/client; retain saved records.
revoke execute on function public.portal_passport_vet_contact(uuid,bigint,jsonb) from service_role;
