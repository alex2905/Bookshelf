-- Bookshelf, part 2: earlier readings, lent-out books, and limits for the shared photo reader. Run once, after schema.sql.

alter table public.books
  add column earlier jsonb not null default '[]' check (jsonb_typeof(earlier) = 'array' and length(earlier::text) <= 10000),
  add column lent_on date,
  add constraint only_paper_is_out check (lent_on is null or 'paper' = any (formats));

-- Who has a book. Only the owner sees the name; friends just see that the book is out.
create table public.loans (
  book uuid primary key references public.books on delete cascade,
  owner uuid not null default auth.uid() references public.profiles on delete cascade,
  person text not null check (char_length(person) between 1 and 60)
);
create index loans_owner on public.loans (owner);
alter table public.loans enable row level security;
create policy "own loans" on public.loans for all to authenticated using (owner = (select auth.uid()))
  with check (owner = (select auth.uid()) and exists (select 1 from public.books b where b.id = book and b.owner = (select auth.uid())));
revoke all on public.loans from anon, authenticated;
grant select, insert, update, delete on public.loans to authenticated;

-- Photos read with the shared Claude key: for the first account and its friends only,
-- 30 a day each and 100 a day in total, because the owner pays for them.
create table public.photo_use (
  person uuid not null references public.profiles on delete cascade,
  day date not null default current_date,
  n int not null default 0,
  primary key (person, day)
);
alter table public.photo_use enable row level security;
revoke all on public.photo_use from anon, authenticated;

create function public.take_photo(use_one boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); host uuid;
begin
  if me is null then return 'signed out'; end if;
  select id into host from auth.users order by created_at, id limit 1;
  if me <> host and not exists (select 1 from public.friends where person = host and friend = me) then return 'not allowed'; end if;
  perform pg_advisory_xact_lock(hashtext('take_photo'));
  if coalesce((select n from public.photo_use where person = me and day = current_date), 0) >= 30
     or coalesce((select sum(n) from public.photo_use where day = current_date), 0) >= 100 then return 'limit'; end if;
  if use_one then insert into public.photo_use (person, n) values (me, 1) on conflict (person, day) do update set n = public.photo_use.n + 1; end if;
  return 'ok';
end $$;
revoke execute on function public.take_photo(boolean) from public, anon;
grant execute on function public.take_photo(boolean) to authenticated;
