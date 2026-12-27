-- A lost/deleted listing has no row yet. Recovery must upload its photos before
-- atomically publishing its metadata. The same sole-owner check still applies;
-- visitors and non-owners gain no permissions. Only UUID property folders qualify.
begin;
alter policy "Owner uploads property images" on storage.objects
with check (
  bucket_id = 'property-photos'
  and (select public.is_site_owner())
  and (storage.foldername(name))[1] ~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'
);
commit;
