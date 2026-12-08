-- Two-phone demo starting data. Run in the Supabase SQL editor after migrations 002-005.
-- Change the two emails below to the accounts signed in on each phone.
-- Safe to run again: it clears both accounts' wishes and open requests first.

do $$
declare
  samsung_email text := 'george@example.com';
  second_email text := 'nour@example.com';
  samsung_id uuid;
  second_id uuid;
begin
  select id into samsung_id from auth.users where email = samsung_email;
  select id into second_id from auth.users where email = second_email;

  if samsung_id is null or second_id is null then
    raise exception 'Sign up both accounts in the app first (missing %)',
      case when samsung_id is null then samsung_email else second_email end;
  end if;

  update public.profiles set location = 'El Shorouk' where id = samsung_id;
  update public.profiles set location = 'Madinaty' where id = second_id;

  -- clear earlier demo runs between these two accounts
  update public.requests set status = 'withdrawn', updated_at = now()
  where status = 'pending'
    and (requester_id in (samsung_id, second_id));
  delete from public.wishes where owner_id in (samsung_id, second_id);

  -- Samsung: wants a denim jacket in M near El Shorouk
  insert into public.wishes (owner_id, kind, category, size, area_id, keywords)
  values (samsung_id, 'Exchange', 'Outerwear', 'M', 'el-shorouk', 'denim jacket');

  -- second phone: wants a hoodie in M
  insert into public.wishes (owner_id, kind, category, size, keywords)
  values (second_id, 'Exchange', 'Tops', 'M', 'hoodie');

  -- the hoodie: reuse the Samsung's newest available Tops listing in M if there is one
  update public.listings
  set type = 'Exchange', price = null, area_id = 'el-shorouk', colour = 'Grey'
  where id = (
    select id from public.listings
    where owner_id = samsung_id and status = 'available'
      and category = 'Tops' and size = 'M'
    order by created_at desc limit 1
  );

  if not found then
    raise notice 'No available Tops listing in M on the Samsung account yet: list the grey hoodie in the app (Swap, Tops, M, El Shorouk), then run this again.';
  end if;
end $$;
