-- Ejecutar una vez desde SQL Editor en un proyecto Supabase nuevo.
begin;

-- Una única cuenta propietaria. Sin permisos de escritura para clientes.
create table public.site_owner (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null unique references auth.users(id) on delete cascade
);
alter table public.site_owner enable row level security;
revoke all on public.site_owner from anon, authenticated;

create function public.is_site_owner() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.site_owner where user_id = (select auth.uid())); $$;
revoke all on function public.is_site_owner() from public;
grant execute on function public.is_site_owner() to anon, authenticated;

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 120),
  description text not null check (length(trim(description)) between 10 and 10000),
  city text not null check (length(trim(city)) between 1 and 100),
  neighborhood text not null default '' check (length(neighborhood) <= 100),
  type text not null check (type in ('Apartamento', 'Casa', 'Local', 'Oficina')),
  price numeric(12,2) not null check (price > 0 and price <= 999999999),
  currency text not null default 'USD' check (currency in ('USD', 'DOP')),
  bedrooms integer not null default 0 check (bedrooms between 0 and 100),
  bathrooms integer not null default 0 check (bathrooms between 0 and 100),
  area numeric(10,2) not null check (area > 0 and area <= 1000000),
  status text not null default 'Disponible' check (status in ('Disponible', 'Reservado', 'Alquilado')),
  published boolean not null default false,
  photos text[] not null default '{}' check (cardinality(photos) <= 20),
  created_at timestamptz not null default now(),
  constraint published_has_photo check (not published or cardinality(photos) > 0)
);
alter table public.properties enable row level security;
revoke all on public.properties from anon, authenticated;
grant select on public.properties to anon, authenticated;
grant insert, update, delete on public.properties to authenticated;
grant select, insert, update, delete on public.site_owner, public.properties to service_role;

create policy "Public reads published properties" on public.properties
for select to anon, authenticated using (published or (select public.is_site_owner()));
create policy "Owner inserts" on public.properties
for insert to authenticated with check ((select public.is_site_owner()));
create policy "Owner updates" on public.properties
for update to authenticated using ((select public.is_site_owner())) with check ((select public.is_site_owner()));
create policy "Owner deletes" on public.properties
for delete to authenticated using ((select public.is_site_owner()));
create index properties_public_catalog on public.properties (created_at desc) where published;

-- Imágenes públicas, incluso en borradores si alguien conoce la URL.
-- No almacenar contratos, cédulas, fotos privadas ni otros datos sensibles.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('property-photos', 'property-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Owner uploads property images" on storage.objects
for insert to authenticated with check (
  bucket_id = 'property-photos' and (select public.is_site_owner())
  and exists (select 1 from public.properties p where p.id::text = (storage.foldername(name))[1])
);
create policy "Owner lists property images" on storage.objects
for select to authenticated using (bucket_id = 'property-photos' and (select public.is_site_owner()));
create policy "Owner deletes property images" on storage.objects
for delete to authenticated using (bucket_id = 'property-photos' and (select public.is_site_owner()));

commit;

-- DESPUÉS de crear la cuenta en Authentication > Users:
-- insert into public.site_owner (user_id) values ('UUID-REAL-DEL-PROPIETARIO');
-- Desactivar registros nuevos en Authentication > Settings/Sign In.
