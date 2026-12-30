-- Bookshelf: run once in Supabase > SQL Editor.
-- Each person writes only their own books. Friends can read each other's books.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default 'Reader' check (char_length(name) between 1 and 60)
);
create table public.invites (
  owner uuid primary key references public.profiles on delete cascade,
  code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)
);
create table public.friends (
  person uuid not null references public.profiles on delete cascade,
  friend uuid not null references public.profiles on delete cascade,
  primary key (person, friend), check (person <> friend)
);
create table public.books (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references public.profiles on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  author text not null default '' check (char_length(author) <= 200),
  formats text[] not null default '{}' check (formats <@ array['paper','kindle','ebook','audio']),
  status text not null default 'read' check (status in ('read','reading','want')),
  rating smallint not null default 0 check (rating between 0 and 5),
  started date,
  finished date,
  isbn text not null default '' check (char_length(isbn) <= 20),
  asin text not null default '' check (char_length(asin) <= 20),
  cover text not null default '' check (cover = '' or cover like 'https://%'),
  url text not null default '' check (url = '' or url like 'https://%'),
  note text not null default '' check (char_length(note) <= 2000),
  lend boolean not null default false,
  created timestamptz not null default now(),
  constraint only_paper_is_lent check (not lend or 'paper' = any (formats))
);
create index books_owner on public.books (owner);

create function public.is_friend(other uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.friends where person = auth.uid() and friend = other) $$;

alter table public.profiles enable row level security;
alter table public.invites  enable row level security;
alter table public.friends  enable row level security;
alter table public.books    enable row level security;

create policy "see self and friends" on public.profiles for select to authenticated using (id = (select auth.uid()) or public.is_friend(id));
create policy "rename self" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own code" on public.invites for select to authenticated using (owner = (select auth.uid()));
create policy "own friends" on public.friends for select to authenticated using (person = (select auth.uid()));
create policy "read own and friends" on public.books for select to authenticated using (owner = (select auth.uid()) or public.is_friend(owner));
create policy "add own" on public.books for insert to authenticated with check (owner = (select auth.uid()));
create policy "change own" on public.books for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
create policy "remove own" on public.books for delete to authenticated using (owner = (select auth.uid()));

revoke all on public.profiles, public.invites, public.friends, public.books from anon, authenticated;
grant select on public.profiles, public.invites, public.friends to authenticated;
grant update (name) on public.profiles to authenticated;
grant select, insert, update, delete on public.books to authenticated;

-- A new account gets a profile and a private invite code.
create function public.new_reader() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'name'), 60), ''), 'Reader'));
  insert into public.invites (owner) values (new.id);
  return new;
end $$;
create trigger on_new_reader after insert on auth.users for each row execute function public.new_reader();

-- Entering someone's code connects both people.
create function public.add_friend(invite text) returns text
language plpgsql security definer set search_path = '' as $$
declare other uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select owner into other from public.invites where code = lower(trim(invite));
  if other is null or other = auth.uid() then return null; end if;
  insert into public.friends values (auth.uid(), other), (other, auth.uid()) on conflict do nothing;
  return (select name from public.profiles where id = other);
end $$;

create function public.remove_friend(other uuid) returns void
language sql security definer set search_path = '' as
$$ delete from public.friends where (person = auth.uid() and friend = other) or (person = other and friend = auth.uid()) $$;

-- Deletes the caller's account and everything they stored.
create function public.delete_me() returns void
language sql security definer set search_path = '' as
$$ delete from auth.users where id = auth.uid() $$;

revoke execute on function public.is_friend(uuid), public.add_friend(text), public.remove_friend(uuid), public.delete_me(), public.new_reader() from public, anon;
grant execute on function public.is_friend(uuid), public.add_friend(text), public.remove_friend(uuid), public.delete_me() to authenticated;
