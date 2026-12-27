-- Functional check against a temporary copy of the real table constraints.
-- Does not write to public.properties or any persistent table.
begin;
create temporary table operation_validation (like public.properties including all) on commit drop;
insert into operation_validation (title, description, city, type, operation, price, area, status)
values ('Prueba de venta', 'Registro temporal de prueba', 'Portoviejo', 'Terreno', 'Venta', 45000, 500, 'Vendido'),
       ('Prueba de alquiler', 'Registro temporal de prueba', 'Portoviejo', 'Departamento', 'Alquiler', 500, 90, 'Alquilado');
do $$
begin
  begin
    update operation_validation set status = 'Alquilado' where operation = 'Venta';
    raise exception 'Sale incorrectly accepted rental status';
  exception when check_violation then null;
  end;
  begin
    update operation_validation set status = 'Vendido' where operation = 'Alquiler';
    raise exception 'Rental incorrectly accepted sold status';
  exception when check_violation then null;
  end;
  begin
    update operation_validation set operation = 'Otra';
    raise exception 'Invalid operation incorrectly accepted';
  exception when check_violation then null;
  end;
end;
$$;
rollback;
