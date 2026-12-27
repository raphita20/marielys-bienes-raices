begin;
alter table public.client_reviews drop constraint client_reviews_comment_check;
alter table public.client_reviews add constraint client_reviews_comment_check
  check (char_length(btrim(comment)) between 10 and 350);
create or replace function public.submit_client_review(reviewer_name text, stars integer, review_text text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare limits public.review_submission_limits; new_id uuid;
begin
  if reviewer_name is null or stars is null or review_text is null
     or char_length(btrim(reviewer_name)) not between 2 and 60
     or char_length(btrim(review_text)) not between 10 and 350
     or stars not between 1 and 5
     or reviewer_name ~ '[[:cntrl:]]' then raise exception 'Revisa el nombre, las estrellas y el comentario (máximo 350 caracteres).'; end if;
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
commit;
