-- Exercises the real owner-only recovery function, then rolls EVERYTHING back.
-- No photos, accounts, or persistent catalogue changes are made by this test.
begin;
do $$
begin
  begin
    perform public.restore_property_catalog('[]'::jsonb, false, '[]'::jsonb);
    raise exception 'Recovery incorrectly allowed a request without an owner';
  exception when insufficient_privilege then null;
  end;
end;
$$;
select set_config('request.jwt.claims', jsonb_build_object('sub', (select user_id from public.site_owner))::text, true);
set local role authenticated;
do $$
declare original jsonb; modified jsonb; snapshot jsonb; recovered integer; stale_rejected boolean := false;
begin
  select coalesce(jsonb_agg(to_jsonb(p) order by p.id), '[]'::jsonb) into original from public.properties p;
  if jsonb_array_length(original) = 0 then raise exception 'Requires an existing catalogue for this rollback-only test'; end if;
  modified := jsonb_set(original, '{0,title}', to_jsonb('Prueba temporal de recuperación'::text));
  recovered := public.restore_property_catalog(modified, false, original);
  if recovered <> jsonb_array_length(original) then raise exception 'Incomplete recovery'; end if;
  select jsonb_agg(to_jsonb(p) order by p.id) into snapshot from public.properties p;
  if snapshot <> modified then raise exception 'Recovery did not preserve all fields'; end if;
  begin
    perform public.restore_property_catalog(original, false, original);
  exception when raise_exception then stale_rejected := true;
  end;
  if not stale_rejected then raise exception 'Stale snapshot was not rejected'; end if;
  begin
    perform public.restore_property_catalog(jsonb_set(modified, '{0,price}', '-1'::jsonb), false, modified);
    raise exception 'Invalid price incorrectly accepted';
  exception when check_violation then null;
  end;
  select jsonb_agg(to_jsonb(p) order by p.id) into snapshot from public.properties p;
  if snapshot <> modified then raise exception 'A failed recovery changed data'; end if;
  perform public.restore_property_catalog(jsonb_build_array(modified->0), true, modified);
  if exists(select 1 from public.properties where id <> (modified->0->>'id')::uuid and published) then raise exception 'Later listings were not hidden'; end if;
  select jsonb_agg(to_jsonb(p) order by p.id) into snapshot from public.properties p;
  perform public.restore_property_catalog(original, false, snapshot);
  select jsonb_agg(to_jsonb(p) order by p.id) into snapshot from public.properties p;
  if snapshot <> original then raise exception 'Original catalogue was not restored exactly'; end if;
end;
$$;
rollback;
