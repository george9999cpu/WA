--wear again database
--run this once in the supabase sql editor of a new project

--profiles: one row for every signed up user
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  location text not null default '',
  bio text not null default '' check (char_length(bio) <= 120),
  avatar_url text,
  updated_at timestamptz not null default now()
);

--listings: clothes for sale, exchange or donation
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text not null check (char_length(trim(description)) > 0),
  size text not null check (size in ('XS', 'S', 'M', 'L', 'XL', 'XXL')),
  category text not null check (category in ('Tops', 'Bottoms', 'Outerwear', 'Dresses', 'Other')),
  condition text not null check (condition in ('New', 'Like new', 'Good', 'Fair')),
  type text not null check (type in ('Sale', 'Exchange', 'Donation')),
  price numeric check (price is null or price > 0),
  photo_url text not null,
  status text not null default 'available' check (status in ('available', 'reserved', 'completed')),
  created_at timestamptz not null default now(),
  --a sale always needs a price
  check (type <> 'Sale' or price is not null)
);

--requests: a user asks to buy, exchange or receive a listing
create table public.requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  requester_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  type text not null check (type in ('Sale', 'Exchange', 'Donation')),
  offer_description text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  --an exchange must say what is offered
  check (type <> 'Exchange' or char_length(trim(coalesce(offer_description, ''))) > 0)
);

--one open request per user per listing (a rejected one can be sent again)
create unique index requests_one_open_per_user
  on public.requests (listing_id, requester_id)
  where status <> 'rejected';

--make a profile when a user signs up, using the name and location from the sign up form
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, name, location)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'location', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

--row level security
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.requests enable row level security;

--profiles: signed in users can see names and locations, but only change their own
create policy "Signed in users read profiles" on public.profiles
  for select to authenticated
  using (true);

create policy "Users edit own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

--listings: everyone signed in can browse, only the owner can change
create policy "Signed in users read listings" on public.listings
  for select to authenticated
  using (true);

create policy "Users add own listings" on public.listings
  for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Users edit own listings" on public.listings
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Users delete own listings" on public.listings
  for delete to authenticated
  using ((select auth.uid()) = owner_id);

--requests: only the requester and the listing owner can see a request
create policy "Requester and owner read requests" on public.requests
  for select to authenticated
  using (
    (select auth.uid()) = requester_id
    or exists (
      select 1 from public.listings l
      where l.id = requests.listing_id and l.owner_id = (select auth.uid())
    )
  );

--a request is only allowed for someone else's available listing of the same type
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
  );

--only the listing owner decides on a request
create policy "Owner updates requests" on public.requests
  for update to authenticated
  using (
    exists (
      select 1 from public.listings l
      where l.id = requests.listing_id and l.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.listings l
      where l.id = requests.listing_id and l.owner_id = (select auth.uid())
    )
  );

--the owner may only change the status column of a request
revoke update on public.requests from authenticated;
grant update (status) on public.requests to authenticated;

--realtime: send listing and request changes to the phones that listen
alter publication supabase_realtime add table public.listings, public.requests;

--storage: one public bucket, every user uploads into a folder named after their id
insert into storage.buckets (id, name, public)
values ('photos', 'photos', true);

create policy "Upload to own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "See own folder" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Replace in own folder" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Delete from own folder" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
