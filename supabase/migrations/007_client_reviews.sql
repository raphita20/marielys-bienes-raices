begin;
create table public.client_reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 60),
  rating smallint not null check (rating between 1 and 5),
  comment text not null check (char_length(btrim(comment)) between 10 and 600),
  created_at timestamptz not null default now()
);
create index client_reviews_recent on public.client_reviews(created_at desc, id);
alter table public.client_reviews enable row level security;
revoke all on public.client_reviews from anon, authenticated;
grant select on public.client_reviews to anon, authenticated;
grant delete on public.client_reviews to authenticated;
create policy "Anyone reads reviews" on public.client_reviews for select to anon, authenticated using (true);
create policy "Only owner deletes reviews" on public.client_reviews for delete to authenticated using ((select public.is_site_owner()));

-- Kept separately so deleting a review cannot reset public submission limits.
-- No IP addresses, email addresses, cookies, or device identifiers are collected.
create table public.review_submission_limits (
  singleton boolean primary key default true check(singleton),
  last_submission timestamptz,
  day date,
  daily_count integer not null default 0
);
insert into public.review_submission_limits(singleton) values (true);
alter table public.review_submission_limits enable row level security;
revoke all on public.review_submission_limits from anon, authenticated;

create function public.submit_client_review(reviewer_name text, stars integer, review_text text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare limits public.review_submission_limits; new_id uuid;
begin
  if reviewer_name is null or stars is null or review_text is null
     or char_length(btrim(reviewer_name)) not between 2 and 60
     or char_length(btrim(review_text)) not between 10 and 600
     or stars not between 1 and 5
     or reviewer_name ~ '[[:cntrl:]]' then raise exception 'Revisa el nombre, las estrellas y el comentario.'; end if;
  select * into limits from public.review_submission_limits where singleton for update;
  if limits.last_submission > now() - interval '30 seconds'
     or (limits.day = current_date and limits.daily_count >= 100) then
    raise exception 'En este momento hay muchos envíos. Espera un momento y vuelve a intentar.';
  end if;
  if exists(select 1 from public.client_reviews where lower(name)=lower(btrim(reviewer_name)) and comment=btrim(review_text) and created_at > now()-interval '24 hours') then
    raise exception 'Esta opinión ya fue publicada.';
  end if;
  insert into public.client_reviews(name,rating,comment) values (btrim(reviewer_name), stars, btrim(review_text)) returning id into new_id;
  update public.review_submission_limits set last_submission=now(), day=current_date,
    daily_count=case when limits.day=current_date then limits.daily_count+1 else 1 end where singleton;
  return new_id;
end;
$$;
revoke all on function public.submit_client_review(text,integer,text) from public;
grant execute on function public.submit_client_review(text,integer,text) to anon, authenticated;
commit;
