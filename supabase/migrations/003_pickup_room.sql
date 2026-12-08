--wear again migration 003: the pickup room
--after a request is accepted the two people agree a public meeting point and time,
--then one phone shows a single-use code and the other scans it to complete the handover.

--areas: approximate public districts. a listing is placed at its area centre, never at an address.
create table public.areas (
  id text primary key,
  name text not null,
  latitude double precision not null,
  longitude double precision not null,
  --lower case spellings that people write in their profile location
  aliases text[] not null default '{}',
  neighbours text[] not null default '{}'
);

insert into public.areas (id, name, latitude, longitude, aliases, neighbours) values
  ('el-shorouk', 'El Shorouk', 30.1200, 31.6160,
    array['el shorouk', 'el-shorouk', 'elshorouk', 'al shorouk', 'shorouk', 'الشروق'],
    array['madinaty', 'new-cairo']),
  ('madinaty', 'Madinaty', 30.1000, 31.6400,
    array['madinaty', 'madinati', 'مدينتي'],
    array['el-shorouk', 'new-cairo']),
  ('nasr-city', 'Nasr City', 30.0560, 31.3460,
    array['nasr city', 'nasr-city', 'madinet nasr', 'مدينة نصر'],
    array['new-cairo']),
  ('new-cairo', 'New Cairo', 30.0300, 31.4700,
    array['new cairo', 'new-cairo', 'fifth settlement', '5th settlement', 'tagamoa', 'el tagamoa', 'القاهرة الجديدة', 'التجمع'],
    array['el-shorouk', 'madinaty', 'nasr-city']);

--public places where a handover can happen. check each one before the demo.
create table public.meeting_points (
  id uuid primary key default gen_random_uuid(),
  area_id text not null references public.areas (id),
  name text not null
);

insert into public.meeting_points (area_id, name) values
  ('el-shorouk', 'El Shorouk City Club, main gate'),
  ('madinaty', 'Open Air Mall, main entrance'),
  ('nasr-city', 'City Stars, main entrance'),
  ('new-cairo', 'Cairo Festival City Mall, main entrance'),
  ('new-cairo', 'Point 90 Mall, main entrance');

--meetups: a proposal is either answered (confirmed), replaced by a counter proposal, or cancelled
create table public.meetups (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  proposed_by uuid not null references public.profiles (id) on delete cascade,
  meeting_point_id uuid not null references public.meeting_points (id),
  meet_at timestamptz not null,
  note text not null default '' check (char_length(note) <= 120),
  status text not null default 'proposed' check (status in ('proposed', 'confirmed', 'replaced', 'cancelled')),
  created_at timestamptz not null default now(),
  answered_at timestamptz
);

--only one open plan per request
create unique index meetups_one_open_per_request
  on public.meetups (request_id)
  where status in ('proposed', 'confirmed');

--handover codes: only a hash is stored, each code lives five minutes and works once
create table public.handover_codes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  code_hash text not null unique,
  issued_by uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.areas enable row level security;
alter table public.meeting_points enable row level security;
alter table public.meetups enable row level security;
alter table public.handover_codes enable row level security;

create policy "Signed in users read areas" on public.areas
  for select to authenticated
  using (true);

create policy "Signed in users read meeting points" on public.meeting_points
  for select to authenticated
  using (true);

--the exact place and time are private to the two people in the request
create policy "Participants read their meetups" on public.meetups
  for select to authenticated
  using (
    exists (
      select 1
      from public.requests r
      join public.listings l on l.id = r.listing_id
      where r.id = meetups.request_id
        and (select auth.uid()) in (r.requester_id, l.owner_id)
    )
  );

--meetups and codes only change through the functions below; nobody reads codes directly
revoke insert, update, delete on public.areas, public.meeting_points, public.meetups from authenticated, anon;
revoke all on public.handover_codes from authenticated, anon;

--the two people in a request, or an error for anyone else
create function public.check_participant(r public.requests)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or auth.uid() not in (r.requester_id, public.request_owner(r)) then
    raise exception 'You are not part of this request.';
  end if;
end;
$$;

create function public.hash_handover_code(p_code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(extensions.digest(upper(trim(p_code)), 'sha256'), 'hex');
$$;

--propose a place and time, or counter the other person's proposal
create function public.propose_meetup(
  p_request_id uuid,
  p_meeting_point_id uuid,
  p_meet_at timestamptz,
  p_note text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.requests;
  cairo_time time;
  new_id uuid;
begin
  select * into r from public.requests where id = p_request_id for update;
  if not found then
    raise exception 'This request no longer exists.';
  end if;

  perform public.check_participant(r);

  if r.status <> 'accepted' then
    raise exception 'A meetup can only be planned for an accepted request.';
  end if;

  if not exists (select 1 from public.meeting_points where id = p_meeting_point_id) then
    raise exception 'Choose one of the listed meeting points.';
  end if;

  if p_meet_at < now() + interval '15 minutes' then
    raise exception 'Choose a time at least 15 minutes from now.';
  end if;

  if p_meet_at > now() + interval '14 days' then
    raise exception 'Choose a time within the next 14 days.';
  end if;

  cairo_time := (p_meet_at at time zone 'Africa/Cairo')::time;
  if cairo_time < time '09:00' or cairo_time > time '21:00' then
    raise exception 'Choose a time between 9:00 and 21:00, when the meeting point is busy.';
  end if;

  --a new proposal replaces the open one, so there is never more than one plan to answer
  update public.meetups
    set status = 'replaced', answered_at = now()
    where request_id = r.id and status in ('proposed', 'confirmed');

  --a code made for the old plan must not complete the new one
  update public.handover_codes
    set expires_at = now()
    where request_id = r.id and used_at is null and expires_at > now();

  insert into public.meetups (request_id, proposed_by, meeting_point_id, meet_at, note)
    values (r.id, auth.uid(), p_meeting_point_id, p_meet_at, left(trim(coalesce(p_note, '')), 120))
    returning id into new_id;

  return new_id;
end;
$$;

--only the person who did not propose can confirm
create function public.confirm_meetup(p_meetup_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.meetups;
  r public.requests;
begin
  select * into m from public.meetups where id = p_meetup_id for update;
  if not found then
    raise exception 'This meetup no longer exists.';
  end if;

  select * into r from public.requests where id = m.request_id for update;
  perform public.check_participant(r);

  if m.proposed_by = auth.uid() then
    raise exception 'The other person has to confirm your proposal.';
  end if;

  if m.status <> 'proposed' then
    raise exception 'This proposal was already answered. Pull down to refresh.';
  end if;

  if r.status <> 'accepted' then
    raise exception 'This request is no longer accepted.';
  end if;

  if m.meet_at < now() then
    raise exception 'This time has already passed. Suggest a new one.';
  end if;

  update public.meetups set status = 'confirmed', answered_at = now() where id = m.id;
end;
$$;

--call off the plan but keep the swap: either person can then propose again
create function public.cancel_meetup(p_meetup_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.meetups;
  r public.requests;
begin
  select * into m from public.meetups where id = p_meetup_id for update;
  if not found then
    raise exception 'This meetup no longer exists.';
  end if;

  select * into r from public.requests where id = m.request_id for update;
  perform public.check_participant(r);

  if m.status not in ('proposed', 'confirmed') then
    raise exception 'This meetup is no longer open.';
  end if;

  update public.meetups set status = 'cancelled', answered_at = now() where id = m.id;

  update public.handover_codes
    set expires_at = now()
    where request_id = r.id and used_at is null and expires_at > now();
end;
$$;

--make a new code for the person showing it. any older unused code stops working.
create function public.create_handover_code(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.requests;
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  random_bytes bytea;
  new_code text := '';
  valid_until timestamptz := now() + interval '5 minutes';
begin
  select * into r from public.requests where id = p_request_id for update;
  if not found then
    raise exception 'This request no longer exists.';
  end if;

  perform public.check_participant(r);

  if r.status = 'completed' then
    raise exception 'This handover is already complete.';
  end if;

  if r.status <> 'accepted' then
    raise exception 'This request is %, so there is nothing to hand over.', r.status;
  end if;

  if not exists (select 1 from public.meetups where request_id = r.id and status = 'confirmed') then
    raise exception 'Confirm the meetup first.';
  end if;

  update public.handover_codes
    set expires_at = now()
    where request_id = r.id and used_at is null and expires_at > now();

  --six characters without look-alikes such as 0 and O, so the code can also be typed
  random_bytes := extensions.gen_random_bytes(6);
  for i in 0..5 loop
    new_code := new_code || substr(alphabet, (get_byte(random_bytes, i) % 32) + 1, 1);
  end loop;

  insert into public.handover_codes (request_id, code_hash, issued_by, expires_at)
    values (r.id, public.hash_handover_code(new_code), auth.uid(), valid_until);

  return jsonb_build_object('code', new_code, 'expiresAt', valid_until);
end;
$$;

--scan: the other person's phone sends the code. both garments and the request complete together.
--scanning a code again after success answers already_completed, so a lost reply is safe to retry.
create function public.complete_handover(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.handover_codes;
  r public.requests;
  garment_ids uuid[];
begin
  select * into c from public.handover_codes
    where code_hash = public.hash_handover_code(p_code)
    for update;

  if not found then
    raise exception 'This code is not valid. Check it or ask for a new one.';
  end if;

  select * into r from public.requests where id = c.request_id for update;
  perform public.check_participant(r);

  if r.status = 'completed' then
    return jsonb_build_object('requestId', r.id, 'outcome', 'already_completed');
  end if;

  if c.used_at is not null then
    raise exception 'This code was already used.';
  end if;

  if c.issued_by = auth.uid() then
    raise exception 'Scan the code with the other phone, not the one showing it.';
  end if;

  if r.status <> 'accepted' then
    raise exception 'This request is %, so it cannot be handed over.', r.status;
  end if;

  if c.expires_at <= now() then
    raise exception 'This code expired. Ask for a new one.';
  end if;

  if not exists (select 1 from public.meetups where request_id = r.id and status = 'confirmed') then
    raise exception 'The meetup was cancelled. Agree a new one first.';
  end if;

  garment_ids := array_remove(array[r.listing_id, r.offered_listing_id], null);

  perform 1 from public.listings where id = any (garment_ids) order by id for update;

  if exists (select 1 from public.listings where id = any (garment_ids) and status <> 'reserved') then
    raise exception 'The garments are no longer reserved for this request.';
  end if;

  update public.listings set status = 'completed' where id = any (garment_ids);
  update public.requests set status = 'completed', updated_at = now() where id = r.id;
  update public.handover_codes set used_at = now(), used_by = auth.uid() where id = c.id;

  --every other open request for these garments can no longer happen
  update public.requests
    set status = 'closed', closed_reason = 'This garment has gone to someone else.', updated_at = now()
    where id <> r.id
      and status in ('pending', 'accepted')
      and (listing_id = any (garment_ids) or offered_listing_id = any (garment_ids));

  return jsonb_build_object('requestId', r.id, 'outcome', 'completed');
end;
$$;

--when an accepted request ends without a handover, its plan and codes end too
create function public.close_pickup_when_request_ends()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'accepted' and new.status <> 'accepted' then
    update public.meetups
      set status = 'cancelled', answered_at = now()
      where request_id = new.id
        and (status = 'proposed' or (status = 'confirmed' and new.status <> 'completed'));

    update public.handover_codes
      set expires_at = now()
      where request_id = new.id and used_at is null and expires_at > now();
  end if;
  return new;
end;
$$;

create trigger requests_close_pickup
  after update of status on public.requests
  for each row execute procedure public.close_pickup_when_request_ends();

revoke execute on function public.check_participant(public.requests) from public, anon;
revoke execute on function public.propose_meetup(uuid, uuid, timestamptz, text) from public, anon;
revoke execute on function public.confirm_meetup(uuid) from public, anon;
revoke execute on function public.cancel_meetup(uuid) from public, anon;
revoke execute on function public.create_handover_code(uuid) from public, anon;
revoke execute on function public.complete_handover(text) from public, anon;

grant execute on function public.propose_meetup(uuid, uuid, timestamptz, text) to authenticated;
grant execute on function public.confirm_meetup(uuid) to authenticated;
grant execute on function public.cancel_meetup(uuid) to authenticated;
grant execute on function public.create_handover_code(uuid) to authenticated;
grant execute on function public.complete_handover(text) to authenticated;

alter publication supabase_realtime add table public.meetups;
