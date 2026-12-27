-- Owner-only atomic catalogue recovery. Does not restore authentication or settings.
begin;
create function public.restore_property_catalog(backup_records jsonb, hide_other_published boolean, expected_catalog jsonb)
returns integer language plpgsql security invoker set search_path = '' as $$
declare restored_count integer;
begin
  if not public.is_site_owner() then raise exception 'Owner authorization required' using errcode = '42501'; end if;
  if jsonb_typeof(backup_records) is distinct from 'array' or jsonb_array_length(backup_records) > 5000
    or jsonb_typeof(expected_catalog) is distinct from 'array' then raise exception 'Invalid backup'; end if;
  lock table public.properties in share row exclusive mode;
  if coalesce((select jsonb_agg(to_jsonb(p) order by p.id) from public.properties p), '[]'::jsonb) <> expected_catalog then
    raise exception 'The catalogue changed. Review it before restoring.';
  end if;
  insert into public.properties (id,title,description,city,neighborhood,type,operation,price,currency,bedrooms,bathrooms,area,status,published,photos,created_at)
  select id,title,description,city,neighborhood,type,operation,price,currency,bedrooms,bathrooms,area,status,published,photos,coalesce(created_at, now())
  from jsonb_to_recordset(backup_records) as b(id uuid,title text,description text,city text,neighborhood text,type text,operation text,price numeric,currency text,bedrooms integer,bathrooms integer,area numeric,status text,published boolean,photos text[],created_at timestamptz)
  on conflict (id) do update set title=excluded.title,description=excluded.description,city=excluded.city,neighborhood=excluded.neighborhood,type=excluded.type,operation=excluded.operation,price=excluded.price,currency=excluded.currency,bedrooms=excluded.bedrooms,bathrooms=excluded.bathrooms,area=excluded.area,status=excluded.status,published=excluded.published,photos=excluded.photos,created_at=excluded.created_at;
  get diagnostics restored_count = row_count;
  if hide_other_published then
    update public.properties set published=false where id not in (select (entry->>'id')::uuid from jsonb_array_elements(backup_records) entry);
  end if;
  return restored_count;
end;
$$;
revoke all on function public.restore_property_catalog(jsonb,boolean,jsonb) from public, anon;
grant execute on function public.restore_property_catalog(jsonb,boolean,jsonb) to authenticated;
commit;
