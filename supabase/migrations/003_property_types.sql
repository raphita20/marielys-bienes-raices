-- Add the requested categories without updating or deleting existing listings.
-- Apartamento remains an internal legacy value and is displayed as Departamento.
begin;
alter table public.properties drop constraint properties_type_check;
alter table public.properties add constraint properties_type_check
  check (type in ('Departamento', 'Casa', 'Local', 'Oficina', 'Terreno', 'Apartamento'));
commit;
