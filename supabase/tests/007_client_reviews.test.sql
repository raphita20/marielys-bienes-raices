-- Rollback-only tests: never leave fake reviews in the public wall.
begin;
set local role anon;
do $$
declare review_id uuid; blocked boolean := false;
begin
  begin
    perform public.submit_client_review('A', 6, 'corto');
    raise exception 'Invalid review accepted';
  exception when raise_exception then
    if SQLERRM = 'Invalid review accepted' then raise; end if;
  end;
  begin
    perform public.submit_client_review('Ejemplo de prueba', 4, repeat('x',351));
    raise exception 'Oversized review accepted';
  exception when raise_exception then
    if SQLERRM = 'Oversized review accepted' then raise; end if;
  end;
  review_id := public.submit_client_review('Ejemplo de prueba', 4, 'Texto de prueba temporal que no se publica definitivamente.');
  if not exists(select 1 from public.client_reviews where id=review_id and rating=4) then raise exception 'Review not readable'; end if;
  begin
    perform public.submit_client_review('Otro ejemplo', 3, 'Segundo texto de prueba que debe ser limitado.');
  exception when raise_exception then blocked := true;
  end;
  if not blocked then raise exception 'Submission throttle failed'; end if;
  begin
    delete from public.client_reviews where id=review_id;
    raise exception 'Anonymous deletion allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.client_reviews set rating=5 where id=review_id;
    raise exception 'Anonymous editing allowed';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000099"}', true);
set local role authenticated;
do $$
declare deleted integer;
begin
  delete from public.client_reviews;
  get diagnostics deleted = row_count;
  if deleted <> 0 then raise exception 'Non-owner deleted reviews'; end if;
end;
$$;
reset role;
select set_config('request.jwt.claims', jsonb_build_object('sub', (select user_id from public.site_owner))::text, true);
set local role authenticated;
do $$
declare deleted integer;
begin
  delete from public.client_reviews where name='Ejemplo de prueba';
  get diagnostics deleted = row_count;
  if deleted <> 1 then raise exception 'Owner cannot delete'; end if;
  begin
    update public.client_reviews set rating=5;
    raise exception 'Owner editing allowed';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;
