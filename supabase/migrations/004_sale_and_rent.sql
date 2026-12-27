-- Existing listings remain rentals. No listing text, photo or price is changed.
begin;
alter table public.properties add column operation text not null default 'Alquiler'
  constraint properties_operation_check check (operation in ('Alquiler', 'Venta'));
alter table public.properties drop constraint properties_status_check;
alter table public.properties add constraint properties_status_check
  check (status in ('Disponible', 'Reservado', 'Alquilado', 'Vendido'));
alter table public.properties add constraint properties_operation_status_check
  check ((operation = 'Alquiler' and status <> 'Vendido')
      or (operation = 'Venta' and status <> 'Alquilado'));
create index properties_public_operation on public.properties (operation, created_at desc) where published;
commit;
