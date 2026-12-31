-- Bookshelf, part 3: closes gaps found by attacking a copy of the app. Run once, after 002.

-- Invite codes can be replaced, and removing a friend replaces yours, so the old link stops working.
create function public.reset_code() returns text
language sql security definer set search_path = '' as
$$ update public.invites set code = substr(replace(gen_random_uuid()::text, '-', ''), 1, 12) where owner = auth.uid() returning code $$;

create or replace function public.remove_friend(other uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.friends where (person = auth.uid() and friend = other) or (person = other and friend = auth.uid());
  if found then perform public.reset_code(); end if;
end $$;

-- Whose link is this? Shown before anyone agrees to share.
create function public.invite_name(invite text) returns text
language sql stable security definer set search_path = '' as
$$ select p.name from public.invites i join public.profiles p on p.id = i.owner where i.code = lower(trim(invite)) and auth.uid() is not null $$;

revoke execute on function public.reset_code(), public.invite_name(text) from public, anon;
grant execute on function public.reset_code(), public.invite_name(text) to authenticated;

-- The app never changes an email, so a stolen session can't either. The owner still can, in the SQL Editor.
create function public.keep_email() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'supabase_auth_admin' then raise exception 'The email of an account cannot be changed.'; end if;
  return new;
end $$;
revoke execute on function public.keep_email() from public, anon, authenticated;
grant execute on function public.keep_email() to supabase_auth_admin;
create trigger keep_email before update of email on auth.users for each row
  when (old.email is not null and new.email is distinct from old.email) execute function public.keep_email();

-- No account can fill the database.
create function public.book_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.books where owner = auth.uid()) > 5000 then raise exception 'A shelf holds up to 5000 books.'; end if;
  return null;
end $$;
revoke execute on function public.book_limit() from public, anon, authenticated;
create trigger book_limit after insert on public.books for each statement execute function public.book_limit();
