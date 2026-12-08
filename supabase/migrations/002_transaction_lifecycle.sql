--wear again migration 002: the request lifecycle runs on the server
--run after 001_initial_schema.sql. safe for a database that already has users and listings.
--
--  pending  -> accepted   the owner accepts: the garment (and the offered garment of a swap) becomes reserved
--  pending  -> rejected   the owner says no
--  pending  -> withdrawn  the requester takes the request back
--  accepted -> cancelled  either person calls it off: the reserved garments become available again
--  accepted -> completed  the handover QR code is scanned (migration 003)
--  pending  -> closed     another request for the same garment was completed

create extension if not exists pgcrypto with schema extensions;

--listings: remember when the details (not the status) last changed, so an outdated swap offer can be spotted
alter table public.listings
  add column details_updated_at timestamptz not null default now();

create function public.touch_listing_details()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.title, new.description, new.size, new.category, new.condition, new.type, new.price, new.photo_url)
     is distinct from
     (old.title, old.description, old.size, old.category, old.condition, old.type, old.price, old.photo_url) then
    new.details_updated_at := now();
  end if;
  return new;
end;
$$;

create trigger listings_touch_details
  before update on public.listings
  for each row execute procedure public.touch_listing_details();

--requests: new statuses, the garment offered in a swap, and why a request was closed
alter table public.requests drop constraint requests_status_check;

alter table public.requests
  add constraint requests_status_check
    check (status in ('pending', 'accepted', 'rejected', 'withdrawn', 'cancelled', 'completed', 'closed')),
  add column offered_listing_id uuid references public.listings (id) on delete cascade,
  add column updated_at timestamptz not null default now(),
  add column closed_reason text,
  add constraint requests_offer_is_another_listing
    check (offered_listing_id is null or offered_listing_id <> listing_id);

--older exchange requests keep their text offer and have no offered listing

--one open request per user per listing; a finished one can be sent again
drop index public.requests_one_open_per_user;
create unique index requests_one_open_per_user
  on public.requests (listing_id, requester_id)
  where status in ('pending', 'accepted');

--a garment can only be in one accepted request at a time
create unique index requests_one_accepted_per_listing
  on public.requests (listing_id)
  where status = 'accepted';

create unique index requests_one_accepted_per_offer
  on public.requests (offered_listing_id)
  where status = 'accepted' and offered_listing_id is not null;

--from now on the app changes statuses only through the functions below
revoke insert, update on public.requests from authenticated;
grant insert (listing_id, type, offer_description, offered_listing_id) on public.requests to authenticated;

drop policy "Owner updates requests" on public.requests;

--a request is for someone else's available listing; a swap also offers one of your own available exchange listings
drop policy "Users send requests" on public.requests;

create policy "Users send requests" on public.requests
  for insert to authenticated
  with check (
    (select auth.uid()) = requester_id
    and exists (
      select 1 from public.listings l
      where l.id = requests.listing_id
        and l.owner_id <> (select auth.uid())
        and l.status = 'available'
        and l.type = requests.type
    )
    and (
      requests.offered_listing_id is null
      or (
        requests.type = 'Exchange'
        and exists (
          select 1 from public.listings o
          where o.id = requests.offered_listing_id
            and o.owner_id = (select auth.uid())
            and o.status = 'available'
            and o.type = 'Exchange'
        )
      )
    )
  );

--listings: owners still add and edit details, but the status only changes through functions
revoke insert, update on public.listings from authenticated;
grant insert (title, description, size, category, condition, type, price, photo_url) on public.listings to authenticated;
grant update (title, description, size, category, condition, type, price, photo_url) on public.listings to authenticated;

--a reserved or completed garment is frozen until the request is cancelled
drop policy "Users edit own listings" on public.listings;

create policy "Users edit own available listings" on public.listings
  for update to authenticated
  using ((select auth.uid()) = owner_id and status = 'available')
  with check ((select auth.uid()) = owner_id);

--deleting a reserved garment would silently remove the other person's accepted request
drop policy "Users delete own listings" on public.listings;

create policy "Users delete own listings that are not reserved" on public.listings
  for delete to authenticated
  using ((select auth.uid()) = owner_id and status <> 'reserved');

--who owns the listing a request is for
create function public.request_owner(p_request public.requests)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select owner_id from public.listings where id = p_request.listing_id;
$$;

--accept: lock the request and both garments, check them, then reserve them together
create function public.accept_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.requests;
  wanted public.listings;
  offered public.listings;
begin
  select * into r from public.requests where id = p_request_id for update;
  if not found then
    raise exception 'This request no longer exists.';
  end if;

  --always lock garments in id order, so two accepts on the same garments wait instead of deadlocking
  perform 1 from public.listings
    where id in (r.listing_id, r.offered_listing_id)
    order by id
    for update;

  select * into wanted from public.listings where id = r.listing_id;

  if wanted.owner_id is distinct from auth.uid() then
    raise exception 'Only the owner of the listing can accept this request.';
  end if;

  if r.status <> 'pending' then
    raise exception 'This request was already answered. Pull down to refresh.';
  end if;

  if wanted.status <> 'available' then
    raise exception 'Your % is already %. You cannot accept another request for it.', wanted.title, wanted.status;
  end if;

  if r.offered_listing_id is not null then
    select * into offered from public.listings where id = r.offered_listing_id;

    if offered.owner_id <> r.requester_id or offered.status <> 'available' or offered.type <> 'Exchange' then
      raise exception 'The garment offered in exchange is no longer available.';
    end if;

    if offered.details_updated_at > r.created_at then
      raise exception 'The offered garment was edited after the offer was sent. Ask for a new offer.';
    end if;

    update public.listings set status = 'reserved' where id = offered.id;
  end if;

  update public.listings set status = 'reserved' where id = wanted.id;
  update public.requests set status = 'accepted', updated_at = now() where id = r.id;
end;
$$;

create function public.reject_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.requests;
begin
  select * into r from public.requests where id = p_request_id for update;
  if not found then
    raise exception 'This request no longer exists.';
  end if;

  if public.request_owner(r) is distinct from auth.uid() then
    raise exception 'Only the owner of the listing can reject this request.';
  end if;

  if r.status <> 'pending' then
    raise exception 'This request was already answered. Pull down to refresh.';
  end if;

  update public.requests set status = 'rejected', updated_at = now() where id = r.id;
end;
$$;

create function public.withdraw_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.requests;
begin
  select * into r from public.requests where id = p_request_id for update;
  if not found then
    raise exception 'This request no longer exists.';
  end if;

  if r.requester_id is distinct from auth.uid() then
    raise exception 'Only the person who sent this request can withdraw it.';
  end if;

  if r.status <> 'pending' then
    raise exception 'Only a pending request can be withdrawn.';
  end if;

  update public.requests set status = 'withdrawn', updated_at = now() where id = r.id;
end;
$$;

--cancel an accepted request: both garments go back to available
create function public.cancel_request(p_request_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.requests;
begin
  select * into r from public.requests where id = p_request_id for update;
  if not found then
    raise exception 'This request no longer exists.';
  end if;

  if auth.uid() is null or auth.uid() not in (r.requester_id, public.request_owner(r)) then
    raise exception 'Only the two people in this request can cancel it.';
  end if;

  if r.status <> 'accepted' then
    raise exception 'Only an accepted request can be cancelled.';
  end if;

  perform 1 from public.listings
    where id in (r.listing_id, r.offered_listing_id)
    order by id
    for update;

  update public.listings
    set status = 'available'
    where id in (r.listing_id, r.offered_listing_id) and status = 'reserved';

  update public.requests
    set status = 'cancelled',
        closed_reason = nullif(trim(coalesce(p_reason, '')), ''),
        updated_at = now()
    where id = r.id;
end;
$$;

--the owner's manual status buttons, for garments handed over outside the app.
--not allowed while an accepted request holds the garment: that goes through the pickup room.
create function public.set_listing_status(p_listing_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  l public.listings;
begin
  select * into l from public.listings where id = p_listing_id for update;
  if not found then
    raise exception 'This listing no longer exists.';
  end if;

  if l.owner_id is distinct from auth.uid() then
    raise exception 'You can only change your own listings.';
  end if;

  if exists (
    select 1 from public.requests
    where status = 'accepted' and (listing_id = l.id or offered_listing_id = l.id)
  ) then
    raise exception 'This garment is part of an accepted request. Use the pickup room or cancel the request.';
  end if;

  if not (
    (l.status = 'available' and p_status = 'reserved')
    or (l.status = 'reserved' and p_status in ('available', 'completed'))
  ) then
    raise exception 'A % listing cannot be changed to %.', l.status, p_status;
  end if;

  update public.listings set status = p_status where id = l.id;

  if p_status = 'completed' then
    update public.requests
      set status = 'closed', closed_reason = 'The owner marked this garment as gone.', updated_at = now()
      where status = 'pending' and (listing_id = l.id or offered_listing_id = l.id);
  end if;
end;
$$;

revoke execute on function public.request_owner(public.requests) from public, anon;
revoke execute on function public.accept_request(uuid) from public, anon;
revoke execute on function public.reject_request(uuid) from public, anon;
revoke execute on function public.withdraw_request(uuid) from public, anon;
revoke execute on function public.cancel_request(uuid, text) from public, anon;
revoke execute on function public.set_listing_status(uuid, text) from public, anon;

grant execute on function public.accept_request(uuid) to authenticated;
grant execute on function public.reject_request(uuid) to authenticated;
grant execute on function public.withdraw_request(uuid) to authenticated;
grant execute on function public.cancel_request(uuid, text) to authenticated;
grant execute on function public.set_listing_status(uuid, text) to authenticated;
